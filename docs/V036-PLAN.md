# V0.3.6 execution boundaries

1. Measure the unchanged q8/WASM synthesis path with local authorized model files, 50 original word prompts and 20 original sentences in both existing benchmark voices (am_michael / bf_emma). No microphone/system capture. Public callable boundaries distinguish inference, tokenization, inclusive preprocessing, style/input preparation, PCM assembly, main-thread queue/storage/buffer work and source scheduling. Report physical onset as unverified.
2. Fix only demonstrated queue/storage/cache/preparation defects with regressions first. Keep the model, voices, speed, gain, raw input, IPA and conservative silence offset unchanged. Non-preemptible ONNX inference remains explicitly bounded to one task.
3. Repeat the identical fixture, check output PCM, stress cancellation/voice switching, measure real OCR alongside TTS without Qwen, inspect isolated desktop/320px/390px pages, then run all tests/typechecks/build and commit locally.

No learning database/schema changes, new dependencies, cloud calls, browser-profile reuse, pushing or deployment. Optional derived audio remains separate and bounded. No claim that a playback event is an audible sound.
