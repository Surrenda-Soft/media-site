export function cloneCategoriesByLocality(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;

  for (const [localityId, rawCats] of Object.entries(raw)) {
    if (!localityId || !rawCats || typeof rawCats !== 'object') continue;
    const cleaned = {};
    for (const [category, rawCount] of Object.entries(rawCats)) {
      if (!category) continue;
      const count = Number(rawCount);
      if (Number.isFinite(count) && count > 0) {
        cleaned[category] = count;
      }
    }
    if (Object.keys(cleaned).length > 0) {
      out[localityId] = cleaned;
    }
  }

  return out;
}

export function incrementLocalityCategory(categoriesByLocality, localityId, category) {
  if (!localityId || !category || typeof localityId !== 'string' || typeof category !== 'string') {
    return;
  }
  const existing =
    categoriesByLocality[localityId] && typeof categoriesByLocality[localityId] === 'object'
      ? categoriesByLocality[localityId]
      : {};
  const nextCount = Number(existing[category] || 0) + 1;
  categoriesByLocality[localityId] = {
    ...existing,
    [category]: Number.isFinite(nextCount) && nextCount > 0 ? nextCount : 1,
  };
}

export function decrementLocalityCategory(categoriesByLocality, localityId, category) {
  if (!localityId || !category || typeof localityId !== 'string' || typeof category !== 'string') {
    return;
  }
  const existing = categoriesByLocality[localityId];
  if (!existing || typeof existing !== 'object') return;

  const nextCount = Math.max(0, Number(existing[category] || 0) - 1);
  if (nextCount === 0) {
    delete existing[category];
  } else {
    existing[category] = nextCount;
  }

  if (Object.keys(existing).length === 0) {
    delete categoriesByLocality[localityId];
  }
}

export function buildSnapshotFields(
  existing,
  countsByLocality,
  stateBreakdown,
  categoryBreakdown,
  recentDeeds,
  campaignYear,
  categoriesByLocality
) {
  const totalDeeds = Object.values(countsByLocality).reduce((sum, n) => sum + Number(n || 0), 0);
  const communitiesIlluminated = Object.values(countsByLocality).filter((n) => Number(n) > 0).length;
  const statesParticipating = Object.values(stateBreakdown).filter((n) => Number(n) > 0).length;

  return {
    ...existing,
    campaignYear,
    totalDeeds,
    communitiesIlluminated,
    statesParticipating,
    stateBreakdown,
    categoryBreakdown,
    countsByLocality,
    categoriesByLocality: cloneCategoriesByLocality(categoriesByLocality),
    recentDeeds,
    updatedAt: new Date().toISOString(),
  };
}
