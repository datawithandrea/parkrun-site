// Takes a screenshot of each published Power BI report and saves it as the
// share image for that event page. Run weekly by the GitHub Action.
//
// To add another event later, add one more line to EVENTS.

import { chromium } from "playwright";
import fs from "node:fs/promises";

const EVENTS = [
    {
        folder: "millwaterparkrun",
        file: "millwater-parkrun-share.jpg",
        url: "https://app.powerbi.com/view?r=eyJrIjoiNWVlNmRhODAtNTY0NS00Y2IzLTljYWQtM2MyNWJmYjBhNWZkIiwidCI6ImFkNWEwYmM3LWM4YjMtNDMzNC04NzNlLWJkODQ1NzMxMGIzZSJ9"
    }
];

const WIDTH = 1280;
const HEIGHT = 720;
const RENDER_WAIT_MS = 20000;   // time for the visuals to finish drawing
const MIN_BYTES = 60000;        // smaller than this probably means a blank or loading screen

const browser = await chromium.launch();
let failed = false;

for (const event of EVENTS) {
    const page = await browser.newPage({
        viewport: { width: WIDTH, height: HEIGHT },
        deviceScaleFactor: 1
    });

    try {
        await page.goto(event.url, { waitUntil: "load", timeout: 90000 });
        await page.waitForTimeout(RENDER_WAIT_MS);

        const image = await page.screenshot({ type: "jpeg", quality: 88 });

        if (image.length < MIN_BYTES) {
            throw new Error(`Screenshot looks blank (${image.length} bytes), keeping the old image`);
        }

        await fs.writeFile(`${event.folder}/${event.file}`, image);
        console.log(`Saved ${event.folder}/${event.file} (${image.length} bytes)`);
    } catch (error) {
        console.error(`FAILED ${event.folder}: ${error.message}`);
        failed = true;
    } finally {
        await page.close();
    }
}

await browser.close();

if (failed) {
    process.exit(1);
}
