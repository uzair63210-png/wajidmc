# Ascend

Mobile-friendly fitness web app. Use Node 24 and run `npm ci`, then `npm run dev`. Open the localhost address printed by Vite. For a phone, serve the app over HTTPS with camera permission enabled. Combat requires the shared Node server described below.

- `npm test` runs movement and calendar checks.
- `npm run build` produces the static site in dist.
- `src/app.js` handles navigation, browser storage and workout dialogs.
- `src/dashboard.js` renders the dashboard and exercise artwork.
- `src/progress.js` defines goals, ranks, XP rewards and local calendar rules.
- `src/tracking/session.js` owns video, inference and cleanup.
- `src/tracking/movement.js` classifies body positions and counts complete cycles.

Each local day starts a new quest. All three exercises earn one level together. Each missed day costs one level down to level 1. Progress lives in this browser's local storage. Clearing site data resets it.

## Combat

Open **Combat**, choose squats, push-ups or jumping jacks, then select **Find random opponent**. Both players need separate browser profiles or devices connected to the same server. The queue pairs players choosing the same exercise. Chat is available from pairing through the result screen. Either player can mute or block their rival.

Enable your camera to ready up. After both players are ready, a five-second countdown starts a 30-second round. The server accepts complete starting position → active position → starting position cycles during play. The most reps earns 10 combat points, separate from quest XP. The loser may request a rematch and the winner may accept or decline. Either player may request one after a draw, which awards no points. Each rematch needs fresh camera confirmation.

### Running the multiplayer server

- Use Node 24 with built-in SQLite. Run `npm ci`, `npm run build` and `npm start`. The default address is `http://localhost:3000`. Set HOST and PORT to override the bind address. Vite development and preview also include the API. Static-only hosting supports the solo features.
- For remote play, route the entire site including `/api/arena` through HTTPS to a single process. Preserve the original Host header. Use a persistent, non-public directory for ASCEND_DATA (default `.ascend`). SQLite stores point balances and blocks by hashed browser identity. Clearing the one-year browser cookie loses access to those points and blocks.
- Matchmaking, active rounds and up to 30 chat messages per room live in memory. The server drops inactive players after 12 seconds. Ready and result screens expire after two minutes. Leaving during a round cancels it. Restarting the server closes matches.
- Camera images and joint coordinates stay on the device. The browser sends movement phase changes to the server. Camera errors, latency and modified clients can affect scores. Use for casual play. Public deployment should include traffic limits, abuse reporting and moderation appropriate for the audience.
- Run `npm test` for state and scoring tests. After building, run `node tests/arena-browser.mjs` with Chromium at `/usr/bin/chromium` to test two separate players, simulated landmarks, live scoring, chat, rematch and cleanup against an isolated server.

## Camera

Frame your full body in good light. Use a side view for squats and push-ups and a front view for jacks. Pause briefly at each endpoint. The tracker estimates movements from 2D joint positions and can miscount. It does not assess safe form. Frames stay on the device.

Uses Google's [MediaPipe Pose Landmarker Lite](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task) v1 in public/pose.task. npm install copies matching WASM files from the MediaPipe package. The app needs no API keys.

## Trainer

Open Trainer to choose equipment or use bodyweight only. Edit equipment at any time. Browse all exercises includes lessons requiring gear you don't own. Orange marks the main muscle groups schematically. Pause or scrub to inspect a position. With reduced motion enabled, demos start paused.

- src/trainer/library.js stores exercise cues, muscle groups and equipment requirements.
- src/trainer/coach.js draws joint-based movement on a canvas.
- src/trainer/view.js manages lesson selection, equipment preferences and playback.

Only the three daily quest movements support camera verification for XP. Other lessons are for practice. To test the trainer, run npm run build, start npx vite preview on port 4173 and run node tests/trainer.mjs with Chromium installed at /usr/bin/chromium.

## Planning and progression

Open **Plan** to set your goal, time budget, training days, available gear, experience and movement exclusions. This replaces the default daily quest with scheduled tasks starting this week. The preview shows next Monday through Sunday. A weekly plan uses coached exercises, with automatic alternatives from eligible movements. Keep selections current using Edit plan. Schedule changes apply on Monday. Newly excluded exercises are removed immediately from unfinished days. Each scheduled camera workout earns one level on completion. Rest and practice-only days are protected. Weekly targets adjust with completion and the difficulty rating. The plan is template-based. Browser storage holds preferences and progress.

New profiles default to Balanced. Choose Back, Core, Upper body or Lower body to prioritize accessory work. The planner draws from 21 curated movements, rotates groups on consecutive days and estimates time using a warmup allowance, transitions, rest intervals and three seconds per repetition. Open today's current schedule to run a rest countdown. Existing profiles keep the original eight-exercise selection until edited. Classic retains that selection. These are scheduling heuristics, not measurements of fatigue or medical advice.

## Catalog provenance

The 959 body guides include 64 original additions and 895 text guides imported from [Free Exercise DB](https://github.com/yuhonas/free-exercise-db/tree/a304abf2afcf2d2e89db658431f2a1ae52b5ebf1) under [The Unlicense](https://github.com/yuhonas/free-exercise-db/blob/a304abf2afcf2d2e89db658431f2a1ae52b5ebf1/LICENSE). Rebuild with `node scripts/catalog.mjs path/to/exercises.json` using the upstream dist/exercises.json (SHA-256 92bc8e1dc8f083023edfdf3e10eae7e829e9f64d3d3631d7d268b438b38dc248). Two entries without steps were skipped. Upstream images are excluded. The directory shows reference text, which has not been individually checked by a trainer.

## Live coach

The eight core Three.js demonstrations use a joint rig with highlighted muscle groups and optional equipment. Switch avatars, rotate, zoom or play at half speed. Without WebGL2 the eight core and four face demos have 2D fallbacks. Three movements (squats, push-ups, jumping jacks) support live camera practice. Pose estimates drive the demonstration and rule-based cues for partial motion, hip alignment and arm height. Speech depends on browser support. The camera cannot judge all technique errors. No custom classifier has been validated on real users. See [training notes](training/README.md) for the separate offline model pipeline.

Run `npm test` for progression and pose checks. With the production preview running on localhost:4173, use `node tests/plan-browser.mjs` for the planner, avatar controls and catalog, and `node tests/browser.mjs` for simulated camera access and denial.

Use **Trainer → Muscle explorer** to filter by region, muscle, equipment and difficulty. The 3D map shows approximate surface regions, including projections for deeper muscles. Detailed tags are search heuristics. Run `node training/library/train.mjs` after changing guides or tags to regenerate the TF-IDF index of alternatives. Results share a primary muscle and separate stretching from other activities. Check equipment, difficulty and suitability before substituting.

Choose **All guides → 3D movement** or **3D hold** to find 67 guides sharing 31 motion patterns. Each pattern has a demonstration in Camera practice too. Equipment, grip and stance can differ between variants. Use the written setup for each exercise. Switch to the muscle map or hide the viewer at any time. The other guides use a static, rotatable map. The trainer also has four gentle facial animations. Face workouts are visual guides only. Run `node tests/explorer-browser.mjs` against the production preview to check mobile navigation and rendering.

## Local camera practice

Choose **Trainer → Camera practice** for 25 counted movement patterns and six timed holds. The bundled movement classifier runs on MediaPipe pose features. It was trained on simulated motion, so treat it as experimental. It does not verify equipment, assess safety or award XP. See [training and evaluation](training/recognition/README.md) for reproducible training, limitations and test results.

From a guide, use **Teach my camera** to save a personal pose template. The app averages eight frames per position and stores normalized joint coordinates in this browser. A repetition requires returning to the start. A hold accumulates time only while matching the saved pose. Use the same angle with the full body visible. Subtle movements can be missed. Templates reproduce your examples and cannot judge technique. Use **Forget pattern** to remove a template.

## Diet and food recognition

Open **Diet → Add meal** to capture or upload a photo, confirm a dish suggestion, then enter the recipe. Choose a prepared food or add individual ingredients and quantities. The selected portion equals the recipe total multiplied by servings eaten divided by servings made. Nutrition estimates include calories, protein, carbohydrates, fat, fiber, total sugars, saturated fat, sodium, potassium, calcium, iron, cholesterol and vitamin C. Unknown nutrient values stay unknown in totals. Use **Daily targets** to set optional intake goals.

All inference runs in the browser. The site serves the local model, runtime and reference database as static assets. No API key or external inference endpoint is needed. The diary stores food IDs, serving quantities, names and goals in localStorage on the current browser. Camera frames and photos are not stored in the diary. Recognition suggests a possible dish, not its weight, preparation method or exact ingredients.

### Sources

- [Google AIY Food Classifier V1](https://www.kaggle.com/models/google/aiy/TfLite/vision-classifier-food-v1) version 1, Apache 2.0. The bundled unmodified 1.tflite is renamed food.tflite, SHA-256 03dd6d9129501f97be00775d9e17b5d9ad13be730149352adb8f4ca953b7a650. License in public/nutrition/LICENSE.txt.
- [USDA FoodData Central SR Legacy, April 2018](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip), public domain. The source zip SHA-256 is b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0. Rebuild 7,793 entries with complete energy and macronutrients using `python3 scripts/foods.py path/to/download.zip` at the project root. Retain the bundled reference IDs for existing diary entries.

Run `node tests/diet-browser.mjs path/to/food.jpg` against the production preview on port 4173 for a local recognition and diary test. Run `node tests/practice-browser.mjs` to test the practice camera separately with a simulated stream.


## Design comparison

The comparison used public product documentation and listings, without access to paid programs. Original rig geometry, poses and code are used throughout.

| Reference | Relevant feature | Ascend implementation |
| --- | --- | --- |
| [openGym](https://opengym.ch/docs.html) | Adjustable exercise demo visibility | Movement, anatomy and hidden views plus a collapsible camera demo |
| [FIT40 on Google Play](https://play.google.com/store/apps/details?id=com.trainerize.fit40) | Guided home workouts | Bodyweight sessions with optional gear and a short-session setting |
| [Fitbod](https://help.fitbod.me/hc/en-us/articles/360006269014-Muscle-Recovery) | Per-muscle recovery estimates from logged work | Different groups on adjacent scheduled days within the week, using planned activity only |
| [Hevy](https://hevyapp.com/features/exercise-programming-options) | Automatic rest after a set | Manual rest countdown for today's scheduled exercises |

Run `node tests/poses-browser.mjs` to render a contact sheet of the practice rig. Set the SHEET environment variable to choose an output path.
