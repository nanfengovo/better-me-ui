import radioManifest from "./radio.manifest.json" with { type: "json" };
import animatedMetricManifest from "./animated-metric.manifest.json" with { type: "json" };

/** JSON-only descriptors; declarative adapter metadata, not executable source. */
export const RADIO_MANIFEST = radioManifest;
export const ANIMATED_METRIC_MANIFEST = animatedMetricManifest;
