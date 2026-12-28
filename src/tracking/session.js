import { coach } from "./feedback.js";
import { counter } from "./movement.js";

export async function track(
  video,
  canvas,
  index,
  signal,
  onRep,
  status,
  guide,
) {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: "user", width: 640, height: 480 },
    audio: false,
  });
  let frame, model;
  function stop() {
    cancelAnimationFrame(frame);
    stream.getTracks().forEach((t) => t.stop());
    model?.close();
    model = null;
  }
  // Permission and model loading may resolve after the user leaves the workout.
  if (signal.aborted) return stop();
  signal.addEventListener("abort", stop, { once: true });
  video.srcObject = stream;
  await video.play();
  if (signal.aborted) return;
  status("Loading movement tracker…");
  const { FilesetResolver, PoseLandmarker } =
    await import("@mediapipe/tasks-vision");
  const files = await FilesetResolver.forVisionTasks("/wasm");
  if (signal.aborted) return;
  model = await PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: "/pose.task" },
    runningMode: "VIDEO",
  });
  if (signal.aborted) return stop();
  const ctx = canvas.getContext("2d"),
    assess = coach(index);
  let count = counter();
  let previous = -1;
  const draw = (time) => {
    if (signal.aborted) return;
    frame = requestAnimationFrame(draw);
    if (video.currentTime === previous || video.readyState < 2) return;
    previous = video.currentTime;
    const w = (canvas.width = video.videoWidth),
      h = (canvas.height = video.videoHeight);
    const points = (model.detectForVideo(video, time).landmarks[0] ?? []).map(
      (p) => ({
        ...p,
        x: p.x * w,
        y: p.y * h,
        inside: p.x > 0 && p.y > 0 && p.x < 1 && p.y < 1,
      }),
    );
    const { pose, position, issue, joints } = assess(points, time);
    guide(position, issue);
    ctx.lineWidth = 4;
    for (const [a, b] of [
      [11, 12],
      [11, 13],
      [13, 15],
      [12, 14],
      [14, 16],
      [11, 23],
      [12, 24],
      [23, 24],
      [23, 25],
      [25, 27],
      [24, 26],
      [26, 28],
    ]) {
      if (!(points[a]?.visibility > 0.6 && points[b]?.visibility > 0.6))
        continue;
      ctx.strokeStyle =
        issue && (joints?.includes(a) || joints?.includes(b))
          ? "#ff385e"
          : "#66faff";
      ctx.beginPath();
      ctx.moveTo(points[a].x, points[a].y);
      ctx.lineTo(points[b].x, points[b].y);
      ctx.stroke();
    }

    status(
      issue ||
        {
          missing: "Show your full body in the recommended position",
          moving: "Tracking movement",
          ready: "Starting position detected",
          active: "Return to starting position",
        }[pose],
      issue,
    );
    if (issue && pose !== "ready") count = counter();
    else if (count(pose, time)) onRep();
  };
  frame = requestAnimationFrame(draw);
}
