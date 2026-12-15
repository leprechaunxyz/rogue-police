#!/usr/bin/env python3
"""Live browser acceptance for the isolated public TokenCasebook Preview."""
from __future__ import annotations

import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE_URL = os.environ.get(
    "TOKENCASEBOOK_PREVIEW_URL",
    "https://coinbundlecap-staging-integration-rogue-police-web-staging.leprechaunxyz.workers.dev",
).rstrip("/")
MINT = "So11111111111111111111111111111111111111112"
ARTIFACTS = Path(os.environ.get("TOKENCASEBOOK_ARTIFACT_DIR", "artifacts/token-casebook-browser"))
ARTIFACTS.mkdir(parents=True, exist_ok=True)

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True)
    context = browser.new_context(
        viewport={"width": 1920, "height": 1080},
        record_video_dir=str(ARTIFACTS / "video"),
        record_video_size={"width": 1920, "height": 1080},
        accept_downloads=True,
    )
    page = context.new_page()
    page_errors: list[str] = []
    page.on("pageerror", lambda error: page_errors.append(str(error)))

    response = page.goto(BASE_URL, wait_until="domcontentloaded", timeout=60000)
    if response is None or response.status != 200:
        raise RuntimeError(f"Preview landing did not return HTTP 200: {response.status if response else 'no response'}")

    page.locator("h1").wait_for(timeout=30000)
    if "Look beyond the token." not in page.locator("h1").inner_text():
        raise RuntimeError("Live browser landing hero did not render.")
    if "TokenCasebook" not in page.title() and "TOKENCASEBOOK" not in page.locator("body").inner_text():
        raise RuntimeError("Live browser page does not show the locked TokenCasebook identity.")
    page.screenshot(path=str(ARTIFACTS / "01-landing.png"), full_page=True)

    mint_input = page.locator("#mint")
    mint_input.fill(MINT)
    investigate = page.locator('form.search-panel button[type="submit"]').first
    investigate.wait_for(state="visible", timeout=30000)
    page.wait_for_function(
        "() => { const b = document.querySelector('form.search-panel button[type=submit]'); return !!b && !b.disabled && b.textContent.trim() === 'INVESTIGATE'; }",
        timeout=90000,
    )
    investigate.click()

    page.get_by_role("heading", name="Investigation results").wait_for(timeout=150000)
    page.get_by_role("heading", name="Evidence dossier", exact=False).wait_for(timeout=30000)
    result_text = page.locator("body").inner_text()
    if MINT not in result_text:
        raise RuntimeError("Investigation result does not display the requested wrapped-SOL mint.")
    if "INSUFFICIENT DATA" not in result_text and "PARTIAL" not in result_text:
        raise RuntimeError("Investigation did not render an explicit partial/insufficient-evidence outcome.")
    page.screenshot(path=str(ARTIFACTS / "02-investigation-and-dossier.png"), full_page=True)

    with page.expect_download(timeout=45000) as report_event:
        page.get_by_role("button", name="EXPORT REPORT", exact=True).click()
    report = report_event.value
    report_path = ARTIFACTS / report.suggested_filename
    report.save_as(str(report_path))
    if report_path.stat().st_size < 100:
        raise RuntimeError("Evidence Dossier report export is unexpectedly empty.")

    with page.expect_download(timeout=45000) as json_event:
        page.get_by_role("button", name="EXPORT JSON", exact=True).click()
    json_download = json_event.value
    json_path = ARTIFACTS / json_download.suggested_filename
    json_download.save_as(str(json_path))
    if json_path.stat().st_size < 100:
        raise RuntimeError("Evidence JSON export is unexpectedly empty.")

    page.get_by_role("button", name="CASES", exact=True).click()
    page.get_by_role("heading", name="Recent investigations").wait_for(timeout=30000)
    history_item = page.locator(".history-item").filter(has_text=MINT[:8]).first
    history_item.wait_for(state="visible", timeout=60000)
    history_item.click()
    page.get_by_role("heading", name="Investigation results").wait_for(timeout=60000)
    page.get_by_role("heading", name="Evidence dossier", exact=False).wait_for(timeout=30000)
    page.screenshot(path=str(ARTIFACTS / "03-reopened-case.png"), full_page=True)

    if page_errors:
        raise RuntimeError("Browser runtime errors: " + "; ".join(page_errors[:10]))

    summary = {
        "previewUrl": BASE_URL,
        "httpStatus": response.status,
        "title": page.title(),
        "mint": MINT,
        "investigationRendered": True,
        "evidenceDossierRendered": True,
        "markdownReport": {"name": report.suggested_filename, "bytes": report_path.stat().st_size},
        "jsonExport": {"name": json_download.suggested_filename, "bytes": json_path.stat().st_size},
        "savedCaseReopened": True,
        "browserErrors": page_errors,
    }
    (ARTIFACTS / "acceptance.json").write_text(json.dumps(summary, indent=2))
    video = page.video
    context.close()
    if video:
        video.save_as(str(ARTIFACTS / "token-casebook-browser-acceptance.webm"))
    browser.close()

print(json.dumps(summary, indent=2))
