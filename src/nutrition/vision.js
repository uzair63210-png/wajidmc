// Local inference only. Keep the labels embedded in the matching TFLite model.
let loading;
async function load() {
  const { FilesetResolver, ImageClassifier } =
    await import("@mediapipe/tasks-vision");
  const files = await FilesetResolver.forVisionTasks("/wasm");
  return ImageClassifier.createFromOptions(files, {
    baseOptions: { modelAssetPath: "/nutrition/food.tflite" },
    runningMode: "IMAGE",
    displayNamesLocale: "en",
    maxResults: 12,
  });
}
export async function identify(image) {
  loading ??= load().catch((error) => {
    loading = null;
    throw error;
  });
  const model = await loading;
  const categories = model.classify(image).classifications[0].categories;
  return categories
    .map((c) => ({ name: c.displayName || c.categoryName, score: c.score }))
    .filter(
      (c) =>
        c.name &&
        !c.name.startsWith("/") &&
        !c.name.startsWith("__") &&
        c.score > 0,
    )
    .slice(0, 4);
}
