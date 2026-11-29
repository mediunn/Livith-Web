export default function ImageGradientOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-grayScaleBlack100 to-transparent"
    />
  );
}
