import { maxContourMasks } from './surface-geometry.js';

export const glassVertexShader = `
  attribute vec2 a_position;

  uniform vec2 u_viewport;
  uniform vec4 u_rect;
  uniform vec4 u_basis;

  varying vec2 v_local;
  varying vec2 v_viewport;

  void main() {
    vec2 center = u_rect.xy + (u_rect.zw * 0.5);
    vec2 localOffset = (a_position - 0.5) * u_rect.zw;
    vec2 position = center + (u_basis.xy * localOffset.x) + (u_basis.zw * localOffset.y);
    vec2 clip = (position / u_viewport) * 2.0 - 1.0;
    clip.y *= -1.0;
    gl_Position = vec4(clip, 0.0, 1.0);
    v_local = a_position;
    v_viewport = position;
  }
`;

const buildGlassFragmentShader = (maskCapacity: number): string => `
  precision highp float;

  uniform vec2 u_rect_size;
  uniform float u_pixel_ratio;
  uniform vec4 u_radii;
  uniform vec3 u_pointer;
  uniform float u_edge_width;
  uniform float u_softness;
  uniform float u_opacity;
  uniform float u_light_surface;
  uniform float u_color_dodge;
  uniform float u_corner_focus;
  uniform float u_chroma;
  uniform float u_gain;
  uniform vec3 u_carrier;
  uniform vec3 u_edge_light;
  uniform vec3 u_primary;
  uniform vec3 u_secondary;
  uniform vec3 u_tertiary;
  uniform vec4 u_occluders[${maskCapacity}];
  uniform vec4 u_occluder_basis[${maskCapacity}];
  uniform vec4 u_occluder_radii[${maskCapacity}];
  uniform float u_occluder_count;
  uniform float u_mask_count;

  varying vec2 v_local;
  varying vec2 v_viewport;

  float cornerRadius(vec2 point, vec4 radii) {
    vec2 pair = point.x > 0.0 ? radii.xy : radii.wz;
    return point.y > 0.0 ? pair.y : pair.x;
  }

  // CSS superellipse(log2(3)): |x|^3 + |y|^3 = 1. Project the
  // radial residual onto the analytic unit normal for a first-order distance
  // near the rim. Normalize before taking powers.
  vec3 continuousEdge(vec2 point, vec2 half_size, float radius) {
    vec2 q = abs(point) - half_size + radius;
    if (min(q.x, q.y) <= 0.0) {
      vec2 axis = q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      return vec3(sign(point) * axis, max(q.x, q.y) - radius);
    }
    float scale = max(q.x, q.y);
    vec2 p = q / scale;
    vec2 squared = p * p;
    float norm = pow(dot(squared, p), 1.0 / 3.0);
    vec2 normal = normalize(squared);
    return vec3(sign(point) * normal, (scale - radius / norm) * dot(p, normal));
  }

  float roundedBoxSdf(vec2 point, vec2 half_size, vec4 radii) {
    float radius = cornerRadius(point, radii);
    vec2 q = abs(point) - half_size + radius;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - radius;
  }

  float segmentDistance(vec2 point, vec2 start, vec2 end) {
    vec2 segment = end - start;
    float projection = clamp(dot(point - start, segment) / dot(segment, segment), 0.0, 1.0);
    return length(point - start - segment * projection);
  }

  float edgeDistance(vec2 point, vec2 half_size, vec4 radii) {
    if (u_pointer.z > 0.0) {
      vec2 local = vec2(abs(point.x - u_pointer.x), point.y - half_size.y);
      if (local.x < u_pointer.y + u_pointer.z && local.y > -u_pointer.z) {
        // Replace the bottom segment with two slopes. Measuring the exposed
        // contour directly keeps an internal horizontal seam out of the glass.
        float slope = segmentDistance(local, vec2(u_pointer.y, 0.0), vec2(0.0, u_pointer.z));
        float lowerSegment = length(vec2(max(u_pointer.y - local.x, 0.0), local.y));
        float distance = min(slope, lowerSegment);
        bool inside = local.y <= 0.0 || local.x / u_pointer.y + local.y / u_pointer.z <= 1.0;
        return inside ? -distance : distance;
      }
    }
    return roundedBoxSdf(point, half_size, radii);
  }

  void main() {
    vec2 drawSize = u_rect_size + vec2(0.0, u_pointer.z);
    vec2 point = (v_local * drawSize) - (u_rect_size * 0.5);
    vec2 halfSize = u_rect_size * 0.5;
    vec2 pixelSize = vec2(1.0 / max(u_pixel_ratio, 1.0));
    float antiAlias = max(max(pixelSize.x, pixelSize.y) * 0.75, 0.35);
    vec2 sampleStep = max(pixelSize, vec2(0.35));
    // Only GPU uniforms use the sign bit for Continuous. Lighting and
    // the pointer/circle/capsule path always consume unsigned lengths.
    vec4 radii = abs(u_radii);
    float signedRadius = cornerRadius(point, u_radii);
    float distance;
    vec2 gradient;
    if (signedRadius < 0.0) {
      vec3 edge = continuousEdge(point, halfSize, -signedRadius);
      distance = edge.z;
      gradient = edge.xy;
    } else {
      distance = edgeDistance(point, halfSize, radii);
    }
    float edgeFalloff = clamp(u_softness * 0.05, 0.2, 0.42);
    if (distance >= antiAlias || -distance >= u_edge_width + edgeFalloff + 0.61) discard;
    if (signedRadius >= 0.0) {
      float distanceX = edgeDistance(point + vec2(sampleStep.x, 0.0), halfSize, radii)
        - edgeDistance(point - vec2(sampleStep.x, 0.0), halfSize, radii);
      float distanceY = edgeDistance(point + vec2(0.0, sampleStep.y), halfSize, radii)
        - edgeDistance(point - vec2(0.0, sampleStep.y), halfSize, radii);
      gradient = vec2(distanceX, distanceY) * (0.5 / sampleStep.x);
    }

    float edgeLightLuminance = dot(u_edge_light, vec3(0.2126, 0.7152, 0.0722));
    float lightSurface = u_light_surface >= 0.0
      ? u_light_surface
      : smoothstep(0.55, 0.88, edgeLightLuminance);
    float shortSide = min(u_rect_size.x, u_rect_size.y);
    float aspect = max(u_rect_size.x, u_rect_size.y) / max(shortSide, 1.0);
    float smallestRadius = min(min(u_radii.x, u_radii.y), min(u_radii.z, u_radii.w));
    float roundButton = step(shortSide * 0.45, smallestRadius) * (1.0 - smoothstep(1.02, 1.2, aspect));
    bool darkSurface = lightSurface <= 0.5;
    float surfaceScale = smoothstep(64.0, 144.0, shortSide) * (1.0 - roundButton);
    float volumeScale = darkSurface ? 0.0 : surfaceScale;
    // Stronger-than-tier rims can request panel lighting even on a short pill.
    // Keep the geometric normal and width independent of this lighting curve.
    float darkSurfaceScale = darkSurface ? max(surfaceScale, smoothstep(0.6, 0.8, u_opacity)) : 0.0;
    // Ease only the tangent on tight arcs. Large surfaces retain the full
    // squared normal; circles have no joins. Normalize once after easing.
    vec2 slope = abs(gradient);
    vec2 tangent = smoothstep(vec2(0.0), vec2(0.4), slope);
    vec2 eased = mix(tangent, slope, surfaceScale);
    // Guard a vanishing normal without biasing either end of the diagonal.
    vec2 weighted = gradient * mix(eased, vec2(1.0), roundButton);
    vec2 normal = weighted * inversesqrt(max(dot(weighted, weighted), 0.0001));

    // Project one device pixel onto the curve normal. Coverage belongs
    // after the nonlinear light transfer: otherwise a sliver of the rim can
    // saturate as brightly as a fully covered pixel.
    float silhouette = 1.0;
    float inside = 1.0;
    if (signedRadius < 0.0) {
      float halfSpan = 0.5 * pixelSize.x * max(1.0, slope.x + slope.y);
      // Keep the highlight just inside the CSS fill. An eighth of a device
      // pixel leaves the full transition width on shallow, low-density arcs.
      float rimDistance = distance + 0.125 * pixelSize.x;
      silhouette = 1.0 - smoothstep(-halfSpan, halfSpan, rimDistance);
    } else {
      inside = 1.0 - smoothstep(-antiAlias, antiAlias, distance);
    }

    vec2 keyDirection = normalize(vec2(0.63, 0.78));
    float lighting = dot(normal, keyDirection);
    // Fold both catches onto the upper-left profile through the tangents.
    // Keep the signed normal for focus and the quieter connecting arcs.
    float catchLight = abs(lighting);
    vec2 axis = abs(normal);
    // The sign separates the two catches from the quieter connecting arcs.
    float diagonal = normal.x * normal.y;
    float cornerCatch = abs(diagonal);
    float opposingCornerCatch = max(-diagonal, 0.0);
    float diagonalArc = 2.0 * max(diagonal, 0.0);

    // Let shallow rails share the panel transfer without changing compact controls.
    float elongated = smoothstep(3.0, 5.0, aspect);
    float darkPanelResponse = darkSurface ? max(darkSurfaceScale,
      smoothstep(40.0, 54.0, shortSide) * elongated) : 0.0;

    // Edge width controls light gain while the perimeter stays narrow.
    float thicknessScale = clamp(0.82 + (u_edge_width * 0.55), 0.9, 1.65);
    float chromaticStrength = clamp(0.9 + ((thicknessScale - 1.0) * 1.4), 0.9, 1.8);

    vec3 refractedBase = mix(u_primary, u_secondary, 0.48);
    refractedBase = mix(refractedBase, u_carrier, 0.015);
    float edgeLightCatch = (0.003 + catchLight * 0.012) * (2.0 - thicknessScale) * mix(1.0, 0.24, lightSurface);
    vec3 color = mix(refractedBase, u_edge_light, edgeLightCatch);
    vec3 refraction = mix(u_secondary, u_primary, 0.35);
    color = mix(color, refraction, catchLight * 0.24 * chromaticStrength);
    color = mix(color, u_secondary, axis.x * 0.46 * chromaticStrength);
    vec3 cornerBlend = mix(u_secondary, u_tertiary, 0.5 - axis.y * 0.18);
    color = mix(color, cornerBlend, cornerCatch * 0.38 * chromaticStrength);

    color.r += axis.x * 0.0045 * chromaticStrength;
    color.g += catchLight * 0.055 * chromaticStrength;
    color.b += axis.y * 0.024 * chromaticStrength;
    color = clamp(color, 0.0, 1.0);
    vec3 lightChromaticColor = color * vec3(0.9, 0.95, 1.0);
    color = mix(color, lightChromaticColor, lightSurface * 0.72);
    // Light restores 0.2.0's opacity-dependent color response. The chroma
    // token remains an optional multiplier for applications that tune it.
    vec3 neutralEdgeColor = vec3(dot(color, vec3(0.2126, 0.7152, 0.0722)));
    float legacyChroma = mix(0.12, 1.0, smoothstep(0.3, 0.5, u_opacity));
    float chromaticEdgeStrength = lightSurface > 0.5 ? legacyChroma * u_chroma : u_chroma;
    color = mix(neutralEdgeColor, color, chromaticEdgeStrength);
    // Limit the palette's blue cast on pale backdrops in both catches.
    if (lightSurface > 0.5) {
      float coolExcess = max(color.b - max(color.r, color.g), 0.0);
      color.b -= coolExcess * 0.72;
      // A pale backdrop already carries the page's cool hue. Let the light
      // highlight borrow the neutral edge color instead of adding a saturated
      // cyan band on top of it; the accent only tints the remaining mix.
      color = mix(color, u_edge_light, 0.7);
    }
    // Keep the quiet arcs legible on small controls without lifting whole sides.
    float compact = 1.0 - smoothstep(40.0, 88.0, shortSide);
    float directionalAlpha = smoothstep(0.16, 0.82, catchLight) * 0.44
      + (axis.x * 0.05)
      + (axis.y * 0.034)
      + (cornerCatch * 0.16)
      + (opposingCornerCatch * (0.28 + 0.06 * compact));
    // Broader opposing catches extend along the adjacent edges. Round buttons
    // follow their normals instead of distances to absent bounding-box corners.
    float cornerReach = max(min(u_rect_size.x * 0.65, u_rect_size.y * 2.4), 16.0);
    float topLeftDistance = length(point + halfSize);
    float bottomRightDistance = length(point - halfSize);
    float diagonalDistance = min(topLeftDistance, bottomRightDistance);
    float reach = min(shortSide * 0.36, 96.0);
    float darkCorner = 0.0;
    if (darkSurface) {
      // On a pill the radius alone can exceed the panel's entire reach.
      // Carry a fraction of the catch past the tangent, never past the far end.
      float radius = topLeftDistance < bottomRightDistance ? radii.w : radii.y;
      float end = reach * 1.375 + compact * max(radius - reach * 0.375, 0.0);
      float shoulder = 1.0 - smoothstep(reach * 0.25, end, diagonalDistance);
      shoulder *= mix(0.85, 0.55, compact) * (1.0 - roundButton);
      darkCorner = mix(diagonalArc * diagonalArc, 1.0, shoulder);
    }
    float topLeftFocus = 1.0 - smoothstep(cornerReach * 0.3, cornerReach, topLeftDistance);
    float bottomRightFocus = 1.0 - smoothstep(cornerReach * 0.3, cornerReach, bottomRightDistance);
    // Keep a broad catch from reaching the opposite corners on short rectangles.
    float panelY = u_pointer.z > 0.0 ? (point.y + halfSize.y) / u_rect_size.y : v_local.y;
    topLeftFocus *= 1.0 - smoothstep(0.65, 1.0, max(v_local.x, panelY));
    bottomRightFocus *= 1.0 - smoothstep(0.65, 1.0, max(1.0 - v_local.x, 1.0 - panelY));
    topLeftFocus = mix(topLeftFocus, 1.0, roundButton);
    bottomRightFocus = mix(bottomRightFocus, 1.0, roundButton);
    float focus = lighting < 0.0 ? topLeftFocus : bottomRightFocus;
    float cornerAlpha = 0.75 * lighting * lighting * focus;
    // Preserve a quiet straight side between the two bright catches. Spatial
    // corner focus must not erase the middle of a button's vertical contour.
    cornerAlpha += axis.x * 0.11;
    directionalAlpha = mix(directionalAlpha, cornerAlpha, u_corner_focus);
    float diagonalVolume = 0.0;
    float diagonalFocus = max(topLeftFocus, bottomRightFocus);
    if (volumeScale > 0.0) {
      // Matching envelopes keep the catches equally fine as edge opacity rises.
      diagonalVolume = volumeScale * (1.0 - smoothstep(reach * 0.25, reach * 1.125, diagonalDistance));
      edgeFalloff += 0.61 * diagonalVolume;
      directionalAlpha += 0.24 * catchLight * diagonalVolume;
    }
    if (darkSurface) {
      directionalAlpha += 0.12 * darkSurfaceScale * darkCorner;
      // Keep the dark catch inward falloff restrained to match Light's fine rim.
      edgeFalloff += mix(0.08, 0.28, surfaceScale) * darkCorner;
    }
    float edge = 1.0 - smoothstep(0.0, u_edge_width + edgeFalloff, -distance);
    float uprightCrest = 0.0;
    if (u_rect_size.y > u_rect_size.x) {
      // On tall panels most of each side lies beyond both diagonal catches.
      // Place the crest just inside the antialiased silhouette, tapering into
      // the quiet arcs without extending the tier's inward falloff.
      float upright = smoothstep(1.0, 2.5, aspect) * smoothstep(40.0, 64.0, shortSide);
      float side = upright * mix(axis.x * (0.64 - opposingCornerCatch), 1.0, focus);
      float bevel = smoothstep(0.0, 0.4 * u_edge_width, -distance) * smoothstep(0.0, 0.36, edge);
      edge = mix(edge, max(edge, bevel), side);
      uprightCrest = side * bevel;
    }
    float alpha = inside * edge * u_opacity * directionalAlpha * thicknessScale;
    alpha = clamp(alpha, 0.0, 0.34);
    if (alpha <= 0.0001) discard;

    // The shared canvas paints above every overlay, so an edge would pierce
    // drawers, popovers, and scrims that cover the surface. The DOM material
    // below those overlays already supplies the correct blurred silhouette,
    // so fade the crisp canvas edge out under each occluding rect.
    float occlusionMask = 1.0;
    for (int i = 0; i < ${maskCapacity}; i++) {
      if (float(i) >= u_mask_count) {
        break;
      }
      vec4 occluder = u_occluders[i];
      vec4 occluderBasis = u_occluder_basis[i];
      vec2 occluderDelta = v_viewport - occluder.xy - (occluder.zw * 0.5);
      vec2 occluderPoint = vec2(
        dot(occluderDelta, occluderBasis.xy),
        dot(occluderDelta, occluderBasis.zw)
      );
      vec4 maskRadii = u_occluder_radii[i];
      float maskRadius = cornerRadius(occluderPoint, maskRadii);
      float occluderDistance = maskRadius < 0.0
        ? continuousEdge(occluderPoint, occluder.zw * 0.5, -maskRadius).z
        : roundedBoxSdf(occluderPoint, occluder.zw * 0.5, maskRadii);
      // Foreground plates exclude their interiors; overflow ancestors keep them.
      occlusionMask *= float(i) < u_occluder_count
        ? smoothstep(-antiAlias, 0.0, occluderDistance)
        : 1.0 - smoothstep(-antiAlias, antiAlias, occluderDistance);
    }
    alpha *= occlusionMask;
    if (alpha <= 0.0001) discard;
    float exposure = u_gain * (1.0 + mix(0.04, 0.1, darkSurfaceScale) * darkCorner);
    if (u_color_dodge > 0.5) {
      // Encode a proportional backdrop lift rather than raising its RGB floor.
      // Partial coverage retains the original backdrop near channel clipping.
      float luminance = dot(color, vec3(0.2126, 0.7152, 0.0722));
      // The diagonal peaks share neutral exposure without painting a hue.
      float cornerLuminance = dot((u_primary + u_secondary) * 0.5, vec3(0.2126, 0.7152, 0.0722));
      cornerLuminance = mix(cornerLuminance, edgeLightLuminance, lightSurface * 0.7);
      luminance = mix(luminance, cornerLuminance, diagonalArc);
      float edgeGain = max(2.0 * alpha * luminance - alpha * alpha, 0.0) * exposure;
      float lift = min(0.25 * edgeGain, 0.074);
      float coverage = min(4.0 * edgeGain, 0.67);
      if (volumeScale > 0.0) {
        // A bright crest and a softer inner shoulder share the same narrow bevel.
        float shoulder = min(9.0 * edgeGain, 1.0);
        float ridge = diagonalVolume * smoothstep(0.6, 0.84, edge);
        // Keep weak tangents visible. Cap the proportional lift away from
        // the catches instead of attenuating the quiet arcs a second time.
        float straight = min(0.34 * edgeGain, 0.016 + 0.03 * diagonalFocus);
        float panelLift = mix(straight, 0.032 * shoulder, diagonalVolume);
        float peak = min(0.42 * edgeGain, 0.12);
        lift = mix(lift, mix(panelLift, peak, ridge * ridge), volumeScale);

        // Each channel gains min(lift * channel, coverage * (1 - channel)).
        // Pale backdrops run out of coverage first. Let the material's opacity
        // open that limit, retaining more backdrop on broad panels.
        float broad = smoothstep(192.0, 384.0, shortSide);
        float coverageLimit = mix(0.16, mix(0.92, 0.33, broad), smoothstep(0.2, 0.4, u_opacity));
        float coreCoverage = min(2.1 * edgeGain, coverageLimit);
        float panelCoverage = mix(coverage, shoulder, diagonalVolume);
        float tail = (1.0 - ridge) * (1.0 - ridge);
        coverage = mix(coverage, mix(coreCoverage, panelCoverage, tail * tail), volumeScale);
      }
      if (darkSurface) {
        // Keep dark diagonal catches restrained across both compact controls and
        // larger cards/panels so top-left and bottom-right lift matches Light's
        // balanced presence instead of blooming into bright corner brackets.
        float darkBaseScale = mix(1.35, 1.55, darkSurfaceScale);
        float darkCornerWeight = mix(0.14, 0.34, darkSurfaceScale);
        float darkCoverageCap = mix(0.32, 0.58 + 0.06 * darkCorner, darkSurfaceScale);
        coverage = min(coverage + 0.06 * darkSurfaceScale * darkCorner, darkCoverageCap);
        lift = darkBaseScale * lift + darkCornerWeight * coverage * darkCorner;
        // In 0.4 the overlay transfer supplied a proportional lift of edgeGain
        // over dark backdrop channels. Recover part of its continuous shoulder
        // in the current compositor, without adding a flat painted stroke.
        float shoulder = 1.0 - clamp(max(darkCorner, abs(diagonalArc)), 0.0, 1.0);
        lift = mix(lift, max(lift, 0.78 * edgeGain), darkPanelResponse * shoulder);

        // Dodge adds min(lift * channel, coverage * remaining headroom).
        // Steepen the response near black, but limit the area lit on brighter
        // backdrops. Only the diagonal catches need the extra headroom.
        float panel = smoothstep(88.0, 144.0, shortSide) * (1.0 - roundButton);
        if (u_rect_size.y > u_rect_size.x) {
          panel *= 1.0 - smoothstep(1.0, 2.0, aspect);
        } else {
          // Wide reading surfaces reach card strength above compact toolbar heights.
          panel = max(panel, smoothstep(64.0, 88.0, shortSide) * elongated);
        }
        float panelLift = min(4.2 * edgeGain, 0.56 + 0.14 * darkCorner);
        float panelCoverage = edgeGain * (0.74 + 1.2 * darkCorner);
        lift = mix(lift, max(lift, panelLift), panel);
        coverage = mix(coverage, min(coverage, panelCoverage), panel);
      }
      if (uprightCrest > 0.0) {
        // Preserve the brighter corner response and the backdrop's channel headroom.
        float sideLift = darkSurface ? min(2.4 * edgeGain, 0.75) : min(0.7 * edgeGain, 0.24);
        lift = mix(lift, max(lift, sideLift), uprightCrest);
        coverage = mix(coverage, max(coverage, min(3.0 * edgeGain, 0.72)), uprightCrest);
      }
      if (lift <= 0.0) discard;
      // Covered dodge yields lift = coverage * dodge / (1 - dodge) before clipping.
      float dodge = lift / (coverage + lift);
      gl_FragColor = vec4(vec3(dodge), coverage * silhouette);
      return;
    }

    if (lightSurface > 0.5) {
      // On long straight surfaces, reduce the theme tint in the middle so it
      // does not overpower the composited backdrop's own warm or cool color.
      // The existing directional corners and compact controls are unchanged.
      float wideFactor = smoothstep(3.0, 5.0, u_rect_size.x / max(u_rect_size.y, 1.0));
      float wideReach = max(min(u_rect_size.x * 0.5, u_rect_size.y * 1.25), 16.0);
      float distanceFromEnds = min(v_local.x, 1.0 - v_local.x) * u_rect_size.x;
      float wideMiddle = wideFactor * smoothstep(wideReach * 0.7, wideReach, distanceFromEnds);
      // Removing theme chroma must preserve luminance along the straight rim.
      vec3 neutralHighlight = vec3(dot(color, vec3(0.2126, 0.7152, 0.0722)));
      color = mix(color, neutralHighlight, wideMiddle);
    } else {
      // The dark overlay fallback also lifts the backdrop without adding
      // palette chroma. Keep the luminance of the existing lighting profile.
      color = vec3(dot(color, vec3(0.2126, 0.7152, 0.0722)));
      exposure *= 1.0 + mix(0.22, 0.45, darkSurfaceScale) * darkCorner;
    }
    // Match the former release response at middle gray without adding RGB
    // independently of the backdrop. Gain scales the completed response.
    vec3 channelGain = clamp((2.0 * alpha * color - vec3(alpha * alpha)) * exposure, 0.0, 1.0);
    // Overlay with Cs=(1+g)/2 gives Cb + g*min(Cb,1-Cb).
    // Each live backdrop channel contributes only its available headroom;
    // a colored pale backdrop can brighten without clipping to a white rim.
    vec3 encodedGain = (vec3(1.0) + channelGain) * 0.5;
    gl_FragColor = vec4(encodedGain, silhouette);
  }
`;

/** Keep the full-capacity shader shared across contexts and package verification */
export const glassFragmentShader = buildGlassFragmentShader(maxContourMasks);

/** Specialize the mask arrays and constant loop bound only for smaller WebGL1 contexts */
export const getGlassFragmentShader = (maskCapacity: number): string =>
  maskCapacity === maxContourMasks ? glassFragmentShader : buildGlassFragmentShader(maskCapacity);
