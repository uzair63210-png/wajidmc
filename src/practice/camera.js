import { visible } from "./features.js";

const bones = [
  [11, 12],
  [11, 13],
  [12, 14],
  [13, 15],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [24, 26],
  [25, 27],
  [26, 28],
];
function overlay(canvas, points) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#54ecd7";
  for (const [a, b] of bones) {
    if (!visible(points[a]) || !visible(points[b])) continue;
    ctx.beginPath();
    ctx.moveTo(points[a].x, points[a].y);
    ctx.lineTo(points[b].x, points[b].y);
    ctx.stroke();
  }
}
export async function camera(video, canvas, signal, observe, failed) {
  let stream, detector, frame;
  function stop() {
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach((track) => track.stop());
    if (video.srcObject === stream) video.srcObject = null;
    detector?.close();
    detector = null;
  }
  signal.addEventListener("abort", stop, { once: true });
  stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: "user", width: 640, height: 480 },
    audio: false,
  });
  if (signal.aborted) return stop();
  stream.getVideoTracks()[0].addEventListener("ended", failed, { signal });
  video.srcObject = stream;
  await video.play();
  if (signal.aborted) return;
  const { FilesetResolver, PoseLandmarker } =
    await import("@mediapipe/tasks-vision");
  const files = await FilesetResolver.forVisionTasks("/wasm");
  if (signal.aborted) return;
  detector = await PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: "/pose.task" },
    runningMode: "VIDEO",
  });
  if (signal.aborted) return stop();
  let last = -Infinity,
    mediaTime = -1;
  function tick(time) {
    if (signal.aborted) return;
    frame = requestAnimationFrame(tick);
    // Match training's 10 Hz sampling and avoid duplicate frames.
    if (
      time - last < 90 ||
      video.readyState < 2 ||
      video.currentTime === mediaTime
    )
      return;
    mediaTime = video.currentTime;
    last = time;
    try {
      const { videoWidth: w, videoHeight: h } = video;
      if (w !== canvas.width || h !== canvas.height) {
        canvas.width = w;
        canvas.height = h;
      }
      const result = detector.detectForVideo(video, time);
      const points = (result.landmarks[0] ?? []).map(
        ({ x, y, visibility }) => ({
          x: x * w,
          y: y * h,
          inside: x > 0 && x < 1 && y > 0 && y < 1,
          visibility,
        }),
      );
      overlay(canvas, points);
      observe(points, time);
    } catch (error) {
      failed(error);
    }
  }
  frame = requestAnimationFrame(tick);
}
