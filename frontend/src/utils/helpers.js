export function extractErrorMessage(error, fallback = "Something went wrong") {
  const responseMessage = error?.response?.data?.message;
  const responseError = error?.response?.data?.error;
  const rawMessage = responseError || responseMessage || error?.message || fallback;

  if (
    typeof responseError === "string" &&
    responseError.includes("E11000 duplicate key error") &&
    responseError.includes("user_1")
  ) {
    return "Patient registration is blocked by an old MongoDB unique index `user_1` on the `patients` collection. Drop that index from the database, then try again.";
  }

  if (
    typeof responseMessage === "string" &&
    responseMessage.toLowerCase().startsWith("error ") &&
    typeof responseError === "string" &&
    responseError.trim()
  ) {
    return responseError;
  }

  return rawMessage;
}

export function formatDate(value, options = {}) {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: options.withTime ? "short" : undefined,
  }).format(date);
}

export function formatConfidence(value) {
  if (value === undefined || value === null || value === "") return "-";
  const numericValue = Number(value);
  if (Number.isNaN(numericValue)) return "-";
  return `${numericValue.toFixed(numericValue % 1 === 0 ? 0 : 2)}%`;
}

export function formatRole(role) {
  if (!role) return "-";
  return role.charAt(0).toUpperCase() + role.slice(1);
}

export function normaliseAnalysisReview(analysis = {}) {
  return {
    disease:
      analysis.predictedDisease ||
      analysis.result ||
      analysis.doctorReview ||
      "-",
    notes:
      analysis.doctorNotes ||
      analysis.doctorReview ||
      analysis.result ||
      "",
    confidence:
      analysis.confidence !== undefined && analysis.confidence !== null
        ? `${analysis.confidence}%`
        : "-",
    reviewer:
      analysis.doctor?.name ||
      analysis.reviewedBy?.name ||
      analysis.reviewedBy?.email ||
      "-",
  };
}

export function buildUploadUrl(baseUrl, rawPath) {
  if (!rawPath) return "";
  if (rawPath.startsWith("http")) return rawPath;

  const normalizedPath = rawPath.replace(/\\/g, "/").replace(/^\.\//, "");
  const uploadsMatch = normalizedPath.match(/(?:^|\/)(uploads\/.+)$/i);
  const relativePath = uploadsMatch ? uploadsMatch[1] : normalizedPath.replace(/^\/+/, "");
  const uploadPath = relativePath.startsWith("uploads/")
    ? `/${relativePath}`
    : relativePath.startsWith("/uploads/")
      ? relativePath
      : `/${relativePath}`;

  return `${baseUrl}${uploadPath}`.replace(/([^:]\/)\/+/g, "$1");
}

export function getDefaultProfileImage(role) {
  if (role === "doctor") return "/images/default-doctor-avatar.svg";
  if (role === "patient") return "/images/default-patient-avatar.svg";
  return "";
}

export function hasCustomProfileImage(profileImage) {
  return Boolean(String(profileImage || "").trim());
}

export function resolveProfileImageSrc(baseUrl, profileImage, role) {
  if (hasCustomProfileImage(profileImage)) {
    return buildUploadUrl(baseUrl, profileImage);
  }

  return getDefaultProfileImage(role);
}

export function normaliseTopPredictions(predictions = [], analysis = {}) {
  const validPredictions = Array.isArray(predictions)
    ? predictions
      .filter((item) => item?.label)
      .map((item) => ({
        label: item.label,
        confidence: Number(item.confidence ?? 0),
      }))
      .sort((first, second) => second.confidence - first.confidence)
      .slice(0, 3)
    : [];

  if (validPredictions.length) {
    return validPredictions;
  }

  const fallbackLabel =
    analysis.aiPredictedDisease ||
    analysis.predictedDisease ||
    analysis.result;
  const fallbackConfidence = analysis.aiConfidence ?? analysis.confidence;

  if (!fallbackLabel || fallbackConfidence === undefined || fallbackConfidence === null) {
    return [];
  }

  return [{
    label: fallbackLabel,
    confidence: Number(fallbackConfidence),
  }];
}

export function normaliseAnalysisResult(analysis = {}) {
  const predictedDisease =
    analysis.aiPredictedDisease ||
    analysis.predictedDisease ||
    analysis.result ||
    "-";
  const confidenceValue = analysis.aiConfidence ?? analysis.confidence ?? null;
  const topPredictions = normaliseTopPredictions(
    analysis.aiTopPredictions || analysis.aiPrediction?.topPredictions,
    analysis
  );
  const aiStatus = analysis.aiPredictionStatus || (predictedDisease !== "-" ? "completed" : "failed");
  const conditionDetails = analysis.aiConditionDetails || analysis.aiPrediction?.conditionDetails || null;

  return {
    predictedDisease,
    confidenceValue,
    confidenceLabel: formatConfidence(confidenceValue),
    topPredictions,
    aiStatus,
    conditionDetails,
    disclaimer:
      "This result is AI-generated and not a medical diagnosis. Please consult a doctor.",
  };
}
