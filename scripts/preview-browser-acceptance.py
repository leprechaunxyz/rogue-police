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
    def caption(message: str) -> None:
        page.evaluate(
            """(message) => {
              let node = document.getElementById("token-casebook-demo-caption");
              if (!node) {
                node = document.createElement("div");
                node.id = "token-casebook-demo-caption";
                Object.assign(node.style, {
                  position: "fixed", left: "50%", bottom: "82px", transform: "translateX(-50%)",
                  zIndex: "2147483647", width: "min(1100px, calc(100% - 80px))",
                  padding: "15px 22px", borderRadius: "8px", background: "rgba(8, 20, 34, .94)",
                  color: "#fff", font: "600 19px/1.45 Arial, sans-serif", textAlign: "center",
                  boxShadow: "0 8px 32px rgba(0,0,0,.24)", border: "1px solid rgba(255,255,255,.18)"
                });
                document.body.appendChild(node);
              }
              node.textContent = message;
            }""",
            message,
        )

    caption("TokenCasebook — evidence-led Solana token and wallet investigations.")
    page.screenshot(path=str(ARTIFACTS / "01-landing.png"), full_page=False)
    page.wait_for_timeout(7000)

    caption("Start with a Solana mint. No wallet connection or transaction signature is required.")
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
    caption("A live investigation collects market and on-chain observations, then reports what the available data supports.")
    page.wait_for_timeout(9000)
    result_text = page.locator("body").inner_text()
    if MINT not in result_text:
        raise RuntimeError("Investigation result does not display the requested wrapped-SOL mint.")
    if "INSUFFICIENT DATA" not in result_text and "PARTIAL" not in result_text:
        raise RuntimeError("Investigation did not render an explicit partial/insufficient-evidence outcome.")
    page.screenshot(path=str(ARTIFACTS / "02-investigation-summary.png"), full_page=False)
    dossier = page.locator("article.evidence-dossier").first
    dossier.scroll_into_view_if_needed()
    caption("The Evidence Dossier separates observations, derived measurements and contextual review signals.")
    page.wait_for_timeout(11000)
    dossier.screenshot(path=str(ARTIFACTS / "03-evidence-dossier.png"))
    page.locator("details.detail-disclosure").scroll_into_view_if_needed()
    caption("Coverage gaps are explicit. Missing data is not treated as evidence of safety or wrongdoing.")
    page.wait_for_timeout(9000)

    with page.expect_download(timeout=45000) as report_event:
        page.get_by_role("button", name="EXPORT REPORT", exact=True).click()
    report = report_event.value
    report_path = ARTIFACTS / report.suggested_filename
    report.save_as(str(report_path))
    caption("Export the readable Markdown report with its source chronology and limitations.")
    page.wait_for_timeout(6000)
    if report_path.stat().st_size < 100:
        raise RuntimeError("Evidence Dossier report export is unexpectedly empty.")

    with page.expect_download(timeout=45000) as json_event:
        page.get_by_role("button", name="EXPORT JSON", exact=True).click()
    json_download = json_event.value
    json_path = ARTIFACTS / json_download.suggested_filename
    json_download.save_as(str(json_path))
    caption("The JSON export preserves the structured evidence record for reproducibility.")
    page.wait_for_timeout(6000)
    if json_path.stat().st_size < 100:
        raise RuntimeError("Evidence JSON export is unexpectedly empty.")

    page.get_by_role("button", name="CASES", exact=True).click()
    page.get_by_role("heading", name="Recent investigations").wait_for(timeout=30000)
    caption("Saved investigations remain available in case history.")
    page.wait_for_timeout(7000)
    history_item = page.locator(".history-item").filter(has_text=MINT[:8]).first
    history_item.wait_for(state="visible", timeout=60000)
    history_item.click()
    page.get_by_role("heading", name="Investigation results").wait_for(timeout=60000)
    page.get_by_role("heading", name="Evidence dossier", exact=False).wait_for(timeout=30000)
    caption("Reopen the same case and continue from the saved evidence.")
    page.wait_for_timeout(9000)
    page.screenshot(path=str(ARTIFACTS / "04-reopened-case.png"), full_page=False)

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
