# Desktop and phone QA

Baseline: `be4c769` (Work rename). Served the site locally with `python3 -m http.server 8765` and checked Chrome through Playwright at 1400×900 and 390×844. The phone run used a mobile viewport and touch input.

## Coverage

- Home, all 16 `#story-…` routes, all four Work tabs, all four Photography galleries, and all four Motion & XR subtabs, plus the Modern Figures selection in the 360 picker. The legacy `#story-contact` route opens the home Contact section.
- Captured 180 screenshots covering the top, middle, and end of 30 views at both sizes. Reviewed the screenshots for collisions, clipping, and document-wide horizontal scrolling. Horizontal rails inside the gallery, tab, and picker controls are intentional.
- Checked eligible story headings against the section bar, clicked the bar to jump back, and followed links that jump within a story. Opened visible sidenotes, checked their cards and close buttons against the viewport, and used Escape.
- Logged page exceptions, console errors, and local HTTP failures. Ran the offline link and asset checker from PR #190 against this checkout.

## Results

- Both sizes passed the story section checks, in-story jumps, and sidenote checks. The last section of Framing the Cosmos reaches the bottom of the document at desktop size, where the reading bar clears as designed.
- Saw no document-wide horizontal overflow, uncaught JavaScript errors, console errors, or failed local HTTP responses in the final run.
- Verified the Work stack with normal and reduced motion, and the splat viewer by URL, arrow key, and click. The link and asset checker passed 1,501 references.

## Fixes

- Story contents links, phone guide contents, and the reading bar now leave room for the measured fixed menu and applicable bar when jumping. The section bar clears when the reader reaches the bottom.
- Escape closes a sidenote and restores focus to its marker without leaving the story.
- The legacy Contact route closes the previous story and opens Contact.
- Photography and Motion folder tabs track the changing Work header, including the frames after scrolling stops.
- The Gaussian splat viewer loads on a direct link, a click, or arrow-key selection. The phone still starts with the lighter scene and offers the full one on request.

## Follow-up

- Check the top navigation stack on a real iPad and iPhone in Safari. The QA above used Chrome emulation.
- The Reel still puts its title over the video, where it can cross the video's own text. Job 7 moves the title and details above the stage.
