# Tests

`npm install && python3 tools/build.py && npm test` runs `tests/m1.js`: the M1 acceptance run.

It plays N01, N02 and N04 in headless Chrome using the real movement controller, reloads the page in the middle of each mission,
replays a mission, runs every test-mode jump, loads two v0.10 saves, and repeats the older regression checks (ramp, deck, rabbits, lights, frame-rate independence).
Screenshots land in `tests/out/`.

What it does **not** tell you: speed, touch feel, sound, or how anything looks on a real phone or tablet. Software rendering only.

`legacy-v0.10-playthrough.js` is the retired v0.10 script, kept for reference; it no longer matches the mission IDs.
