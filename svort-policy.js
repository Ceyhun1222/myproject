/* Svort Bank SDK capture policy — a faithful port of the passive capture core
   shipped in `svort-bank-demo.apk` (assets/bank-lab-factory/profile.json,
   policyRef pilot-1-candidate.24, bank-sdk 1.0.0-demo.191.6).

   The Android SDK itself cannot run in the mini app: its web shell (ui.js +
   sdk/index.js) expects the native `SvortNativeCamera` bridge and a
   server-issued bootstrapToken. What is portable is the vendor's capture core,
   reproduced here with the same formulas the APK uses:

   - pose from the 4x4 facial transformation matrix (Va/fU in the bundle):
     pitch = atan2(m[6], m[10]), yaw = atan2(-m[2], hypot(m[0], m[1])),
     roll = atan2(m[1], m[0]);
   - interocular distance between iris landmarks 468/473 on a 480px-min-side
     reference (Pa/dU in the bundle);
   - face height ratio (maxY-minY)*h / max(h, w*4/3) for portrait frames
     (Ha in the bundle);
   - qualified frame = face && size && pose && eyes && gaze && motion &&
     distance in range, with the profile limits below;
   - hold window: 6 qualified frames over >=750 ms, a 500 ms frame gap drops
     the run, and a frame that fails only eyes/gaze/motion is tolerated for
     400 ms (holdToleranceMs) before the window resets. */

(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SvortCapturePolicy = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /* profile.json, verbatim. */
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
  });

  /* Bundle constants used by the capture core. */
  var FRAME_GAP_MS = 500;      // ZL in the bundle: a longer gap drops the run
  var MIN_SIDE_PX = 480;       // J2: interocular reference frame
  var MAX_SIDE_PX = 640;       // Wa: upper bound for the scale factor
  var IRIS_LEFT = 468;         // Y2: left iris centre
  var IRIS_RIGHT = 473;        // di: right iris centre

  function score(categories, name) {
    if (!categories) return 1;
    for (var i = 0; i < categories.length; i++) {
      if (categories[i] && categories[i].categoryName === name) {
        var value = categories[i].score;
        return typeof value === "number" && isFinite(value) ? value : 1;
      }
    }
    return 1;
  }

  /* Same as Va/fU: the matrix is row-major, columns are the face's X, Y (up)
     and Z (out of the face) axes. */
  function poseFromMatrix(data) {
    if (!data || data.length < 16) return null;
    var deg = 180 / Math.PI;
    return {
      pitch: Math.atan2(data[6], data[10]) * deg,
      yaw: Math.atan2(-data[2], Math.hypot(data[0], data[1])) * deg,
      roll: Math.atan2(data[1], data[0]) * deg,
    };
  }

  function emptyMetrics() {
    return {
      heightRatio: undefined, interocularPx: 0, motionRatio: undefined,
      pose: null, eyeClosure: { left: 0, right: 0 },
      gaze: { inward: 0, outward: 0, up: 0, down: 0 }, points: null,
    };
  }

  /* Evaluate one MediaPipe frame exactly like the APK's capture core.
     `prevPoints` is the previous frame's scaled landmark array (for motion). */
  function evaluateFrame(result, frame, prevPoints, policy) {
    policy = policy || POLICY;
    var metrics = emptyMetrics();
    var lm = result && result.faceLandmarks && result.faceLandmarks[0];
    if (!lm || !lm.length || !frame || frame.width <= 0 || frame.height <= 0) {
      return { face: false, qualified: false, reason: "face_missing", metrics: metrics };
    }

    var w = frame.width, h = frame.height;
    var minSide = Math.min(w, h);
    var scale = minSide < MIN_SIDE_PX
      ? MIN_SIDE_PX / minSide
      : Math.min(1, MAX_SIDE_PX / Math.max(w, h));
    var points = lm.map(function (p) { return [p.x * w * scale, p.y * h * scale]; });

    var left = points[IRIS_LEFT], right = points[IRIS_RIGHT];
    if (!left || !right) {
      return { face: false, qualified: false, reason: "face_missing", metrics: metrics };
    }
    metrics.interocularPx = Math.hypot(left[0] - right[0], left[1] - right[1]);
    if (!isFinite(metrics.interocularPx) || metrics.interocularPx <= 0) {
      return { face: false, qualified: false, reason: "face_missing", metrics: metrics };
    }

    var categories = result.faceBlendshapes && result.faceBlendshapes[0]
      ? result.faceBlendshapes[0].categories
      : null;
    metrics.eyeClosure = {
      left: score(categories, "eyeBlinkLeft"),
      right: score(categories, "eyeBlinkRight"),
    };
    var dir = function (name) {
      return Math.max(score(categories, name + "Left"), score(categories, name + "Right"));
    };
    metrics.gaze = {
      inward: dir("eyeLookIn"),
      outward: dir("eyeLookOut"),
      up: dir("eyeLookUp"),
      down: dir("eyeLookDown"),
    };

    if (prevPoints && prevPoints.length === points.length) {
      var sum = 0;
      for (var i = 0; i < points.length; i++) {
        sum += Math.hypot(points[i][0] - prevPoints[i][0], points[i][1] - prevPoints[i][1]);
      }
      metrics.motionRatio = sum / points.length / metrics.interocularPx;
    }
    metrics.points = points;

    var matrix = result.facialTransformationMatrixes && result.facialTransformationMatrixes[0];
    metrics.pose = poseFromMatrix(matrix && matrix.data);

    // Portrait frames only, like the APK (the distance step is for a phone).
    if (h >= w) {
      var minY = Infinity, maxY = -Infinity;
      for (var j = 0; j < lm.length; j++) {
        if (lm[j].y < minY) minY = lm[j].y;
        if (lm[j].y > maxY) maxY = lm[j].y;
      }
      metrics.heightRatio = (maxY - minY) * h / Math.max(h, w * 4 / 3);
    }

    var face = true;
    var size = metrics.interocularPx >= policy.minInterocularPx;
    var pose = !!metrics.pose &&
      metrics.pose.yaw >= policy.minYawDeg && metrics.pose.yaw <= policy.maxYawDeg &&
      metrics.pose.pitch >= policy.minPitchDeg && metrics.pose.pitch <= policy.maxPitchDeg &&
      Math.abs(metrics.pose.roll) <= policy.maxRollDeg;
    var eyes = metrics.eyeClosure.left < policy.maxEyeClosure &&
      metrics.eyeClosure.right < policy.maxEyeClosure;
    var gaze = metrics.gaze.inward < policy.maxGaze && metrics.gaze.outward < policy.maxGaze &&
      metrics.gaze.up < policy.maxGaze && metrics.gaze.down < policy.maxGazeDown;
    var motion = metrics.motionRatio === undefined || metrics.motionRatio < policy.maxMotionRatio;
    var distance = metrics.heightRatio === undefined ? undefined
      : metrics.heightRatio > policy.maxFaceHeightRatio ? "farther"
        : metrics.heightRatio < policy.minFaceHeightRatio ? "closer"
          : undefined;

    var qualified = face && size && pose && eyes && gaze && motion && distance === undefined;

    var reason = "ok";
    if (!face) reason = "face_missing";
    else if (distance === "farther") reason = "distance_near";
    else if (distance === "closer") reason = "distance_far";
    else if (!size) reason = "distance_far";
    else if (metrics.pose && metrics.pose.pitch < policy.minPitchDeg) reason = "pose_pitch";
    else if (metrics.pose && metrics.pose.pitch > policy.maxPitchDeg) reason = "pose_pitch";
    else if (!pose) reason = Math.abs(metrics.pose.roll) > policy.maxRollDeg ? "pose_roll" : "pose_yaw";
    else if (!gaze) reason = "gaze";
    else if (!eyes) reason = "eyes";
    else if (!motion) reason = "moving";

    return {
      face: face, size: size, pose: pose, eyes: eyes, gaze: gaze, motion: motion,
      distance: distance, qualified: qualified, reason: reason, metrics: metrics,
    };
  }

  /* Qualified-frame gate mirroring the APK's hold window: qualified frames must
     span >=750 ms and number >=6; a gap over 500 ms drops the run; a frame that
     is face/pose/size-ok but fails eyes/gaze/motion is tolerated for 400 ms. */
  function CaptureGate(policy, clock) {
    this.policy = policy || POLICY;
    this.clock = clock || function () { return Date.now(); };
    this.reset();
  }

  CaptureGate.prototype.reset = function () {
    this.frames = [];
    this.lastFrameAt = null;
    this.firstToleratedAt = null;
    this.lastReason = "face_missing";
    this.ready = false;
  };

  CaptureGate.prototype.snapshot = function (now) {
    var qualified = 0, start = null;
    for (var i = 0; i < this.frames.length; i++) {
      if (this.frames[i].qualified) {
        qualified++;
        if (start === null) start = this.frames[i].t;
      }
    }
    var span = start === null ? 0 : now - start;
    var ready = qualified >= this.policy.requiredQualified &&
      span >= this.policy.minStableWindowMs;
    this.ready = ready;
    return {
      ready: ready,
      count: qualified,
      required: this.policy.requiredQualified,
      progress: Math.min(this.policy.requiredQualified, qualified),
      spanMs: span,
      reason: ready ? "ok" : (qualified >= this.policy.requiredQualified ? "hold" : this.lastReason),
    };
  };

  CaptureGate.prototype.update = function (frame, now) {
    if (typeof now !== "number") now = this.clock();
    var policy = this.policy;

    if (!frame || !frame.face) {
      if (this.lastFrameAt !== null && now - this.lastFrameAt > FRAME_GAP_MS) this.reset();
      this.lastReason = "face_missing";
      return this.snapshot(now);
    }

    if (this.lastFrameAt !== null && now - this.lastFrameAt > FRAME_GAP_MS) this.reset();

    if (frame.qualified) {
      this.frames.push({ t: now, qualified: true });
      this.lastFrameAt = now;
      this.firstToleratedAt = null;
      this.lastReason = "ok";
      this.trim(now);
      return this.snapshot(now);
    }

    // Face, pose and size are fine; only eyes/gaze/motion failed. Tolerate it
    // briefly (holdToleranceMs) so a blink or tremor does not restart the run.
    var tolerated = frame.face && frame.pose && frame.size && frame.distance === undefined;
    if (tolerated) {
      if (this.firstToleratedAt === null) this.firstToleratedAt = now;
      if (now - this.firstToleratedAt <= policy.holdToleranceMs) {
        this.frames.push({ t: now, qualified: false });
        this.lastFrameAt = now;
        this.lastReason = frame.reason;
        this.trim(now);
        return this.snapshot(now);
      }
    }

    this.reset();
    this.lastReason = frame.reason || "face_missing";
    return this.snapshot(now);
  };

  CaptureGate.prototype.trim = function (now) {
    var cutoff = now - Math.max(this.policy.minStableWindowMs * 2, 2000);
    while (this.frames.length && this.frames[0].t < cutoff) this.frames.shift();
  };

  return {
    POLICY: POLICY,
    FRAME_GAP_MS: FRAME_GAP_MS,
    poseFromMatrix: poseFromMatrix,
    evaluateFrame: evaluateFrame,
    CaptureGate: CaptureGate,
  };
});
