/* Svort Bank SDK capture policy — ported from the bank-sdk package
   (`assets/bank-lab-factory/profile.json`, policyRef pilot-1-candidate.24).

   The Android SDK itself cannot run in the mini app: its web shell (ui.js +
   sdk/index.js) expects the native `SvortNativeCamera` bridge and a
   server-issued bootstrapToken. What is portable is the vendor's passive
   capture policy, reproduced here as pure functions so the web and iOS flows
   gate on the same numbers. */

(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SvortCapturePolicy = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var POLICY = Object.freeze({
    maxRollDeg: 15,
    keepPitchDeg: 9.5,
    maxEyeClosure: 0.5,
    maxGaze: 0.5,
    maxGazeDown: 0.7,
    maxMotionRatio: 0.05,
    minInterocularPx: 90,
    requiredQualified: 6,
    minStableWindowMs: 750,
    holdToleranceMs: 400,
    minFaceHeightRatio: 0.18,
    maxFaceHeightRatio: 0.29,
    poseLimitDeg: 50,
    minPitchDeg: -50,
    maxPitchDeg: 50,
    minYawDeg: -50,
    maxYawDeg: 50,
    // The SDK measures 90 px on its 480 px capture profile and spans eye
    // corners, not pupils. Web frames are larger, so the threshold is scaled
    // to the frame width and calibrated for the corner span.
    interocularReferenceWidth: 480,
    interocularCalibration: 0.65,
  });

  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
  }

  function score(categories, name) {
    if (!categories) return 0;
    for (var i = 0; i < categories.length; i++) {
      if (categories[i] && categories[i].categoryName === name) {
        var value = categories[i].score;
        return typeof value === "number" && isFinite(value) ? value : 0;
      }
    }
    return 0;
  }

  /* MediaPipe returns the 4x4 face-to-camera matrix row-major: columns are the
     face's X, Y (up) and Z (out of the face) axes. */
  function poseFromMatrix(data) {
    if (!data || data.length < 16) return null;
    var xUp = data[1], yUp = data[5];
    var xOut = data[2], yOut = data[6], zOut = data[10];
    var roll = Math.atan2(xUp, yUp) * 180 / Math.PI;
    var yaw = Math.atan2(xOut, zOut) * 180 / Math.PI;
    var pitch = Math.atan2(yOut, Math.hypot(xOut, zOut)) * 180 / Math.PI;
    return { rollDeg: roll, yawDeg: yaw, pitchDeg: pitch };
  }

  function emptyMetrics() {
    return {
      heightRatio: 0, interocularPx: 0, rollDeg: 0, yawDeg: 0, pitchDeg: 0,
      eyeClosure: 0, gaze: 0, gazeDown: 0, motionRatio: 0, nose: null,
    };
  }

  /* Evaluate one MediaPipe frame against the policy. Returns the verdict plus
     the measured metrics (used for motion tracking on the next frame). */
  function evaluateFrame(result, frame, prev, policy) {
    policy = policy || POLICY;
    var metrics = emptyMetrics();
    var lm = result && result.faceLandmarks && result.faceLandmarks[0];
    if (!lm || !lm.length) return { ok: false, reason: "face_missing", metrics: metrics };

    var minX = 1, maxX = 0, minY = 1, maxY = 0, seen = 0;
    for (var i = 0; i < lm.length; i++) {
      var p = lm[i];
      if (!p || !isFinite(p.x) || !isFinite(p.y)) continue;
      seen++;
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    if (!seen) return { ok: false, reason: "face_missing", metrics: metrics };
    metrics.heightRatio = maxY - minY;

    var widthPx = (frame && frame.width) || 720;
    var left = lm[33], right = lm[263];
    if (left && right) {
      metrics.interocularPx = Math.hypot(left.x - right.x, left.y - right.y) * widthPx;
    }

    var categories = result.faceBlendshapes && result.faceBlendshapes[0]
      ? result.faceBlendshapes[0].categories
      : null;
    metrics.eyeClosure = Math.max(score(categories, "eyeBlinkLeft"), score(categories, "eyeBlinkRight"));
    metrics.gaze = Math.max(
      score(categories, "eyeLookInLeft"), score(categories, "eyeLookOutLeft"),
      score(categories, "eyeLookInRight"), score(categories, "eyeLookOutRight"),
      score(categories, "eyeLookUpLeft"), score(categories, "eyeLookUpRight")
    );
    metrics.gazeDown = Math.max(score(categories, "eyeLookDownLeft"), score(categories, "eyeLookDownRight"));

    var matrix = result.facialTransformationMatrixes && result.facialTransformationMatrixes[0];
    var pose = poseFromMatrix(matrix && matrix.data);
    if (pose) {
      metrics.rollDeg = pose.rollDeg;
      metrics.yawDeg = pose.yawDeg;
      metrics.pitchDeg = pose.pitchDeg;
    }

    var nose = lm[1];
    if (nose) metrics.nose = { x: nose.x, y: nose.y };
    if (prev && prev.nose && nose && prev.heightRatio > 0.01) {
      metrics.motionRatio = Math.hypot(nose.x - prev.nose.x, nose.y - prev.nose.y) / prev.heightRatio;
    }

    if (metrics.heightRatio < policy.minFaceHeightRatio) {
      return { ok: false, reason: "distance_far", metrics: metrics };
    }
    if (metrics.heightRatio > policy.maxFaceHeightRatio) {
      return { ok: false, reason: "distance_near", metrics: metrics };
    }

    var minInterocular = Math.max(24,
      policy.minInterocularPx * (widthPx / policy.interocularReferenceWidth) * policy.interocularCalibration);
    if (metrics.interocularPx > 0 && metrics.interocularPx < minInterocular) {
      return { ok: false, reason: "distance_far", metrics: metrics };
    }

    if (pose) {
      if (Math.abs(metrics.rollDeg) > policy.maxRollDeg) return { ok: false, reason: "pose_roll", metrics: metrics };
      if (Math.abs(metrics.pitchDeg) > policy.keepPitchDeg) return { ok: false, reason: "pose_pitch", metrics: metrics };
      if (Math.abs(metrics.yawDeg) > policy.poseLimitDeg) return { ok: false, reason: "pose_yaw", metrics: metrics };
    }

    if (metrics.eyeClosure > policy.maxEyeClosure) return { ok: false, reason: "eyes", metrics: metrics };
    if (metrics.gaze > policy.maxGaze) return { ok: false, reason: "gaze", metrics: metrics };
    if (metrics.gazeDown > policy.maxGazeDown) return { ok: false, reason: "gaze_down", metrics: metrics };
    if (metrics.motionRatio > policy.maxMotionRatio) return { ok: false, reason: "moving", metrics: metrics };

    return { ok: true, reason: "ok", metrics: metrics };
  }

  /* Qualified-frame gate: `requiredQualified` frames held over
     `minStableWindowMs`; a gap longer than `holdToleranceMs` drops the run. */
  function CaptureGate(policy, clock) {
    this.policy = policy || POLICY;
    this.clock = clock || function () { return Date.now(); };
    this.frames = [];
    this.lastQualifiedAt = null;
    this.lastReason = "face_missing";
    this.ready = false;
  }

  CaptureGate.prototype.reset = function () {
    this.frames = [];
    this.lastQualifiedAt = null;
    this.lastReason = "face_missing";
    this.ready = false;
  };

  CaptureGate.prototype.snapshot = function (now) {
    var count = this.frames.length;
    var span = count > 1 ? now - this.frames[0] : 0;
    var required = this.policy.requiredQualified;
    var ready = count >= required && span >= this.policy.minStableWindowMs;
    this.ready = ready;
    return {
      ready: ready,
      count: count,
      required: required,
      progress: Math.min(required, count),
      spanMs: span,
      reason: ready ? "ok" : (count >= required ? "hold" : this.lastReason),
    };
  };

  CaptureGate.prototype.update = function (frame, now) {
    var policy = this.policy;
    if (typeof now !== "number") now = this.clock();

    if (!frame || !frame.ok) {
      if (this.lastQualifiedAt !== null && now - this.lastQualifiedAt > policy.holdToleranceMs) {
        this.reset();
      }
      this.lastReason = (frame && frame.reason) || "face_missing";
      return this.snapshot(now);
    }

    if (this.lastQualifiedAt !== null && now - this.lastQualifiedAt > policy.holdToleranceMs) {
      this.reset();
    }

    this.frames.push(now);
    var cutoff = now - Math.max(policy.minStableWindowMs * 2, 2000);
    while (this.frames.length && this.frames[0] < cutoff) this.frames.shift();
    this.lastQualifiedAt = now;
    this.lastReason = "ok";
    return this.snapshot(now);
  };

  return {
    POLICY: POLICY,
    poseFromMatrix: poseFromMatrix,
    evaluateFrame: evaluateFrame,
    CaptureGate: CaptureGate,
  };
});
