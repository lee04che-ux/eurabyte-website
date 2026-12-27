"use client";

import { useEffect } from "react";

export const campaignKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
const storageKey = "eurabyte-campaign";

function currentCampaign() {
  const query = new URLSearchParams(window.location.search);
  return Object.fromEntries(campaignKeys.flatMap(key => {
    const value = query.get(key)?.trim().slice(0, 120);
    return value ? [[key, value]] : [];
  }));
}

export function getCampaign() {
  const current = currentCampaign();
  if (Object.keys(current).length) return current;
  try {
    return JSON.parse(sessionStorage.getItem(storageKey) || "{}");
  } catch {
    return {};
  }
}

export default function CampaignCapture() {
  useEffect(() => {
    const current = currentCampaign();
    try {
      if (Object.keys(current).length) sessionStorage.setItem(storageKey, JSON.stringify(current));
    } catch {
      // The form can still submit when browser storage is blocked.
    }
  });
  return null;
}
