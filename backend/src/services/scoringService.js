const { callLLM } = require('./llmService');
const { CompatibilityScore, TenantProfile, Listing } = require('../models');

/**
 * Build the exact LLM prompt from the spec.
 */
function buildPrompt(listing, tenantProfile) {
  const listingJson = JSON.stringify({
    location: listing.location,
    rent: parseFloat(listing.rent),
    available_from: listing.available_from,
    room_type: listing.room_type,
    furnishing_status: listing.furnishing_status,
  });

  const tenantJson = JSON.stringify({
    preferred_location: tenantProfile.preferred_location,
    budget_min: parseFloat(tenantProfile.budget_min),
    budget_max: parseFloat(tenantProfile.budget_max),
    move_in_date: tenantProfile.move_in_date,
  });

  return `Given this room listing: ${listingJson} and this tenant profile: ${tenantJson},
compute a compatibility score from 0 to 100 based on budget and location match.
Return JSON: { "score": number, "explanation": string }`;
}

/**
 * Rule-based fallback scoring when LLM is unavailable.
 */
function computeFallbackScore(listing, tenantProfile) {
  let locationScore = 0;
  let budgetScore = 0;

  // Location match (case-insensitive, partial match)
  const listingLoc = listing.location.toLowerCase().trim();
  const preferredLoc = tenantProfile.preferred_location.toLowerCase().trim();

  if (listingLoc === preferredLoc) {
    locationScore = 50;
  } else if (listingLoc.includes(preferredLoc) || preferredLoc.includes(listingLoc)) {
    locationScore = 30;
  } else {
    locationScore = 0;
  }

  // Budget match
  const rent = parseFloat(listing.rent);
  const budgetMin = parseFloat(tenantProfile.budget_min);
  const budgetMax = parseFloat(tenantProfile.budget_max);
  const budgetMid = (budgetMin + budgetMax) / 2;

  if (rent >= budgetMin && rent <= budgetMax) {
    // Rent is within budget range — score based on how close to midpoint
    const deviation = Math.abs(rent - budgetMid) / (budgetMid || 1);
    budgetScore = Math.round(50 * (1 - deviation * 0.5));
  } else {
    // Rent is outside budget range
    const distanceFromRange = rent < budgetMin
      ? budgetMin - rent
      : rent - budgetMax;
    const penalty = distanceFromRange / (budgetMid || 1);
    budgetScore = Math.max(0, Math.round(50 * (1 - penalty)));
  }

  const totalScore = Math.min(100, Math.max(0, locationScore + budgetScore));

  const explanation = `[Fallback rule-based score] Location: ${locationScore}/50 (${
    locationScore === 50 ? 'exact match' : locationScore === 30 ? 'partial match' : 'no match'
  }). Budget: ${budgetScore}/50 (rent ₹${rent} vs range ₹${budgetMin}–₹${budgetMax}).`;

  return { score: totalScore, explanation };
}

/**
 * Compute compatibility score for a tenant–listing pair.
 * Uses LLM with fallback to rule-based scoring.
 */
async function computeScoreForPair(tenantId, listingId) {
  const tenantProfile = await TenantProfile.findOne({ where: { user_id: tenantId } });
  const listing = await Listing.findByPk(listingId);

  if (!tenantProfile || !listing) {
    return null;
  }

  let score, explanation, isFallback = false;

  try {
    const prompt = buildPrompt(listing, tenantProfile);
    const result = await callLLM(prompt);

    score = Math.min(100, Math.max(0, Math.round(result.score)));
    explanation = result.explanation || 'AI-computed compatibility score.';
    isFallback = false;
  } catch (err) {
    console.warn(`⚠️  LLM call failed for tenant ${tenantId} × listing ${listingId}: ${err.message}. Using fallback.`);

    const fallback = computeFallbackScore(listing, tenantProfile);
    score = fallback.score;
    explanation = fallback.explanation;
    isFallback = true;
  }

  // Upsert the score
  const [record] = await CompatibilityScore.upsert(
    {
      tenant_id: tenantId,
      listing_id: listingId,
      score,
      explanation,
      is_fallback: isFallback,
      computed_at: new Date(),
    },
    {
      conflictFields: ['tenant_id', 'listing_id'],
    }
  );

  return record || { tenant_id: tenantId, listing_id: listingId, score, explanation, is_fallback: isFallback };
}

/**
 * Compute scores for a tenant against all unfilled listings.
 */
async function computeAllScoresForTenant(tenantId) {
  const listings = await Listing.findAll({ where: { is_filled: false } });
  const results = [];

  for (const listing of listings) {
    const result = await computeScoreForPair(tenantId, listing.id);
    if (result) results.push(result);
  }

  return results;
}

/**
 * Recompute scores for all tenants against a specific listing (when listing changes).
 */
async function recomputeForListing(listingId) {
  const existingScores = await CompatibilityScore.findAll({
    where: { listing_id: listingId },
    attributes: ['tenant_id'],
  });

  for (const s of existingScores) {
    await computeScoreForPair(s.tenant_id, listingId);
  }
}

/**
 * Recompute scores for a tenant against all their scored listings (when profile changes).
 */
async function recomputeForTenant(tenantId) {
  const existingScores = await CompatibilityScore.findAll({
    where: { tenant_id: tenantId },
    attributes: ['listing_id'],
  });

  for (const s of existingScores) {
    await computeScoreForPair(tenantId, s.listing_id);
  }
}

module.exports = {
  computeScoreForPair,
  computeAllScoresForTenant,
  recomputeForListing,
  recomputeForTenant,
  computeFallbackScore,
  buildPrompt,
};
