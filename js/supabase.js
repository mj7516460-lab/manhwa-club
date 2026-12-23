/**
 * MANHWA CLUB
 * Supabase Database Connection
 * Version: 1.0.0
 */

import { createClient } from
  "https://esm.sh/@supabase/supabase-js@2";

// =====================================
// SUPABASE CONFIGURATION
// =====================================

const SUPABASE_URL =
  "https://vfwtilctjjvwpmoblllu.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_B0P34NlMROxK6rAiNdtnTA_tsZz20mj";

// =====================================
// INITIALIZE SUPABASE
// =====================================

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  }
);

// =====================================
// DATABASE CONNECTION TEST
// =====================================

export async function testConnection() {
  try {
    const { data, error } = await supabase
      .from("categories")
      .select("id, name, slug")
      .limit(5);

    if (error) throw error;

    return {
      success: true,
      message: "Supabase connected successfully",
      data
    };

  } catch (error) {
    console.error("Supabase Error:", error);

    return {
      success: false,
      message: error.message
    };
  }
}

// =====================================
// GET ALL PUBLISHED TITLES
// =====================================

export async function getTitles(type = "all") {
  try {
    let query = supabase
      .from("titles")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (type !== "all") {
      query = query.eq("type", type);
    }

    const { data, error } = await query;

    if (error) throw error;

    return {
      success: true,
      data: data || []
    };

  } catch (error) {
    console.error("Get Titles Error:", error);

    return {
      success: false,
      data: [],
      message: error.message
    };
  }
}

// =====================================
// SEARCH TITLES
// =====================================

export async function searchTitles(searchText) {
  try {
    if (!searchText || !searchText.trim()) {
      return getTitles();
    }

    const { data, error } = await supabase
      .from("titles")
      .select("*")
      .eq("is_published", true)
      .ilike("title", `%${searchText.trim()}%`)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return {
      success: true,
      data: data || []
    };

  } catch (error) {
    console.error("Search Error:", error);

    return {
      success: false,
      data: [],
      message: error.message
    };
  }
}

// =====================================
// GET TITLE DETAILS
// =====================================

export async function getTitleDetails(titleId) {
  try {
    const { data, error } = await supabase
      .from("titles")
      .select("*")
      .eq("id", titleId)
      .eq("is_published", true)
      .maybeSingle();

    if (error) throw error;

    return {
      success: true,
      data
    };

  } catch (error) {
    console.error("Title Details Error:", error);

    return {
      success: false,
      data: null,
      message: error.message
    };
  }
}

// =====================================
// GET CHAPTERS
// =====================================

export async function getChapters(titleId) {
  try {
    const { data, error } = await supabase
      .from("chapters")
      .select("*")
      .eq("title_id", titleId)
      .order("chapter_number", { ascending: true });

    if (error) throw error;

    return {
      success: true,
      data: data || []
    };

  } catch (error) {
    console.error("Chapters Error:", error);

    return {
      success: false,
      data: [],
      message: error.message
    };
  }
}

// =====================================
// GET CATEGORIES
// =====================================

export async function getCategories() {
  try {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("name");

    if (error) throw error;

    return {
      success: true,
      data: data || []
    };

  } catch (error) {
    console.error("Categories Error:", error);

    return {
      success: false,
      data: [],
      message: error.message
    };
  }
}

// =====================================
// USER AUTHENTICATION
// =====================================

export async function getCurrentUser() {
  const { data, error } =
    await supabase.auth.getUser();

  if (error) {
    return {
      success: false,
      user: null
    };
  }

  return {
    success: true,
    user: data.user
  };
}

// =====================================
// GET USER FAVORITES
// =====================================

export async function getFavorites() {
  try {
    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      throw new Error("Please login first");
    }

    const { data, error } = await supabase
      .from("favorites")
      .select("id, title_id, created_at, titles(*)")
      .eq("user_id", authData.user.id);

    if (error) throw error;

    return {
      success: true,
      data: data || []
    };

  } catch (error) {
    return {
      success: false,
      data: [],
      message: error.message
    };
  }
}

// =====================================
// ADD FAVORITE
// =====================================

export async function addFavorite(titleId) {
  try {
    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      throw new Error("Please login first");
    }

    const { error } = await supabase
      .from("favorites")
      .insert({
        user_id: authData.user.id,
        title_id: titleId
      });

    if (error) throw error;

    return { success: true };

  } catch (error) {
    return {
      success: false,
      message: error.message
    };
  }
}

// =====================================
// REMOVE FAVORITE
// =====================================

export async function removeFavorite(titleId) {
  try {
    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      throw new Error("Please login first");
    }

    const { error } = await supabase
      .from("favorites")
      .delete()
      .eq("user_id", authData.user.id)
      .eq("title_id", titleId);

    if (error) throw error;

    return { success: true };

  } catch (error) {
    return {
      success: false,
      message: error.message
    };
  }
}

// =====================================
// CONNECTION STATUS
// =====================================

export const MANHWA_CLUB_DATABASE = {
  name: "MANHWA CLUB",
  version: "1.0.0",
  provider: "Supabase",
  connected: true
};

console.log("MANHWA CLUB Database Client Initialized");
