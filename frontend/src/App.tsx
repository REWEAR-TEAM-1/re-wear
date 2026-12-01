import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  Check,
  Heart,
  Leaf,
  LoaderCircle,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  Send,
  Shirt,
  Sparkles,
  X,
  UserRound,
} from "lucide-react";
import {
  ApiError,
  createListing,
  getConversations,
  getMessages,
  getCurrentUser,
  getListings,
  markConversationRead,
  resolveImageUrl,
  signIn,
  signOut,
  signUp,
  sendMessage,
  startConversation,
  uploadImage,
  type AuthUser,
  type Conversation,
  type ConversationMessage,
} from "./api";
import {
  recommendForUser,
  recommendListings,
  similarProducts,
  type MatchPreferences,
} from "./recommendations";
import {
  audiences,
  categories,
  conditions,
  subcategories,
  type Listing,
  type ListingAudience,
  type ListingCategory,
  type ListingDraft,
  type ListingSubcategory,
  type ListingType,
} from "./types";
import {
  languageLocales,
  languageNames,
  languages,
  parseLanguage,
  translations,
  type Language,
} from "./i18n";
import { categoryPath, routeForPath } from "./routes";

type CatalogTab = "ALL" | ListingType;
type AuthMode = "signin" | "signup";

const subcategoryTranslationKeys: Record<ListingSubcategory, keyof typeof translations.en> = {
  HOODIE: "subcategoryHoodie",
  T_SHIRT: "subcategoryTShirt",
  SHIRT: "subcategoryShirt",
  SWEATER: "subcategorySweater",
  PANTS: "subcategoryPants",
  JEANS: "subcategoryJeans",
  SKIRT: "subcategorySkirt",
  DRESS: "subcategoryDress",
  JACKET: "subcategoryJacket",
  COAT: "subcategoryCoat",
  SHOES: "subcategoryShoes",
  BAG: "subcategoryBag",
  ACCESSORY: "subcategoryAccessory",
};

const popularSubcategories: Array<{ category: ListingCategory; subcategory: ListingSubcategory }> = [
  { category: "TOPS", subcategory: "HOODIE" },
  { category: "TOPS", subcategory: "T_SHIRT" },
  { category: "BOTTOMS", subcategory: "PANTS" },
  { category: "BOTTOMS", subcategory: "JEANS" },
  { category: "OUTERWEAR", subcategory: "JACKET" },
  { category: "ACCESSORIES", subcategory: "SHOES" },
  { category: "TOPS", subcategory: "SWEATER" },
  { category: "ACCESSORIES", subcategory: "BAG" },
];

type PriceRange = "" | "under-20000" | "20000-50000" | "over-50000";

const emptyDraft: ListingDraft = {
  title: "",
  description: "",
  sellerName: "",
  category: "TOPS",
  subcategory: null,
  audience: "UNISEX",
  brand: "",
  color: "",
  size: "M",
  condition: "GOOD",
  price: 15000,
  type: "SALE",
  imageUrl: "",
  location: "Seoul",
};

function formatPrice(value: number, language: Language): string {
  return new Intl.NumberFormat(languageLocales[language], {
    style: "currency",
    currency: "KRW",
    maximumFractionDigits: 0,
  }).format(value);
}

function getErrorMessage(error: unknown, fallback: string, networkError: string): string {
  if (!(error instanceof Error) || !error.message) {
    return fallback;
  }
  return ["Failed to fetch", "Load failed"].includes(error.message) ? networkError : error.message;
}

function getAuthErrorMessage(error: unknown, t: typeof translations.en): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return t.authInvalid;
    if (error.status === 409) return t.authDuplicate;
    if (error.status === 400) return t.authInvalidForm;
  }
  return getErrorMessage(error, t.authFailure, t.authFailure);
}

function readSavedIds(): number[] {
  try {
    const saved = window.localStorage.getItem("rewear:saved");
    const parsed: unknown = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) && parsed.every((id) => Number.isInteger(id)) ? parsed : [];
  } catch {
    return [];
  }
}

interface InteractionHistory {
  viewedIds: number[];
  savedIds: number[];
}

function readInteractionHistory(key: string): InteractionHistory {
  try {
    const saved = window.localStorage.getItem(key);
    const parsed: unknown = saved ? JSON.parse(saved) : null;
    if (
      parsed
      && typeof parsed === "object"
      && "viewedIds" in parsed
      && "savedIds" in parsed
      && Array.isArray(parsed.viewedIds)
      && Array.isArray(parsed.savedIds)
      && parsed.viewedIds.every((id) => Number.isInteger(id))
      && parsed.savedIds.every((id) => Number.isInteger(id))
    ) {
      return { viewedIds: parsed.viewedIds, savedIds: parsed.savedIds };
    }
  } catch {
    return { viewedIds: [], savedIds: [] };
  }
  return { viewedIds: [], savedIds: [] };
}

function App() {
  const [language, setLanguage] = useState<Language>(() => {
    try {
      return parseLanguage(window.localStorage.getItem("rewear:language"));
    } catch {
      return "en";
    }
  });
  const t = translations[language];
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const route = routeForPath(pathname);
  const categoryLabels: Record<ListingCategory, string> = {
    TOPS: t.categoryTops,
    BOTTOMS: t.categoryBottoms,
    DRESSES: t.categoryDresses,
    OUTERWEAR: t.categoryOuterwear,
    ACCESSORIES: t.categoryAccessories,
  };
  const conditionLabels: Record<Listing["condition"], string> = {
    NEW: t.newWithTags,
    LIKE_NEW: t.likeNew,
    GOOD: t.goodCondition,
    REWORKABLE: t.readyToRework,
  };
  const audienceLabels: Record<ListingAudience, string> = {
    WOMENS: t.womens,
    MENS: t.mens,
    UNISEX: t.unisex,
  };
  const [listings, setListings] = useState<Listing[]>([]);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("signin");
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [visibleListingCount, setVisibleListingCount] = useState(12);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ListingCategory | "">("");
  const [audience, setAudience] = useState<ListingAudience | "">("");
  const [brandFilter, setBrandFilter] = useState("");
  const [priceRange, setPriceRange] = useState<PriceRange>("");
  const [conditionFilter, setConditionFilter] = useState<Listing["condition"] | "">("");
  const [size, setSize] = useState("");
  const [tab, setTab] = useState<CatalogTab>("ALL");
  const [savedIds, setSavedIds] = useState<number[]>(readSavedIds);
  const interactionKey = user ? `rewear:interactions:user:${user.id}` : "rewear:interactions:guest";
  const [interactionHistory, setInteractionHistory] = useState<InteractionHistory>(
    () => readInteractionHistory(interactionKey),
  );
  const [savedOnly, setSavedOnly] = useState(false);
  const [showMatch, setShowMatch] = useState(false);
  const [matchCategory, setMatchCategory] = useState<ListingCategory | "">("");
  const [matchSize, setMatchSize] = useState("");
  const [matchPreferences, setMatchPreferences] = useState<MatchPreferences>({ category: "", size: "" });
  const [matchMode, setMatchMode] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [messageError, setMessageError] = useState("");

  function navigate(path: string) {
    if (window.location.pathname !== path) {
      window.history.pushState({}, "", path);
    }
    setPathname(path);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function loadListings() {
    setLoading(true);
    setError("");
    try {
      setListings(await getListings());
    } catch (loadError) {
      setError(getErrorMessage(loadError, t.listingLoadFailed, t.networkError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadListings();
  }, []);

  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname);
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch((error: unknown) => {
        if (active) setAuthError(getAuthErrorMessage(error, t));
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    window.localStorage.setItem("rewear:saved", JSON.stringify(savedIds));
  }, [savedIds]);

  useEffect(() => {
    setInteractionHistory(readInteractionHistory(interactionKey));
  }, [interactionKey]);

  useEffect(() => {
    setVisibleListingCount(12);
  }, [pathname, query, category, audience, brandFilter, priceRange, conditionFilter, size, tab, savedOnly, matchMode]);

  useEffect(() => {
    window.localStorage.setItem(interactionKey, JSON.stringify(interactionHistory));
  }, [interactionHistory, interactionKey]);

  useEffect(() => {
    window.localStorage.setItem("rewear:language", language);
    document.documentElement.lang = languageLocales[language];
    document.title = t.pageTitle;
    document.querySelector('meta[name="description"]')?.setAttribute("content", t.pageDescription);
  }, [language, t]);

  const filteredListings = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const base = listings.filter((listing) => {
      const matchesTab = tab === "ALL" || listing.type === tab;
      const matchesCategory = !category || listing.category === category;
      const matchesAudience = !audience || listing.audience === audience
        || ((audience === "WOMENS" || audience === "MENS") && listing.audience === "UNISEX");
      const matchesBrand = !brandFilter.trim()
        || (listing.brand ?? "").toLowerCase().includes(brandFilter.trim().toLowerCase());
      const matchesPrice = !priceRange
        || (priceRange === "under-20000" && listing.price < 20000)
        || (priceRange === "20000-50000" && listing.price >= 20000 && listing.price <= 50000)
        || (priceRange === "over-50000" && listing.price > 50000);
      const matchesCondition = !conditionFilter || listing.condition === conditionFilter;
      const matchesRoute = route.kind !== "category"
        || (listing.category === route.category
          && (!route.subcategory || listing.subcategory === route.subcategory));
      const matchesSize = !size || listing.size.toLowerCase() === size.toLowerCase()
        || listing.size.toLowerCase() === "custom";
      const matchesQuery = !normalizedQuery
        || `${listing.title} ${listing.description} ${listing.sellerName} ${listing.location} ${listing.brand ?? ""} ${listing.color ?? ""} ${listing.category} ${listing.subcategory ?? ""}`
          .toLowerCase()
          .includes(normalizedQuery);
      const matchesSaved = !savedOnly || savedIds.includes(listing.id);
      return matchesTab && matchesCategory && matchesAudience && matchesRoute
        && matchesBrand && matchesPrice && matchesCondition && matchesSize && matchesQuery && matchesSaved;
    });

    return matchMode ? recommendListings(base, matchPreferences) : base;
  }, [audience, brandFilter, category, conditionFilter, listings, matchMode, matchPreferences, priceRange, query, route, savedIds, savedOnly, size, tab]);

  const aiRecommendations = useMemo(
    () => {
      const personalized = recommendForUser(listings, interactionHistory.viewedIds, interactionHistory.savedIds);
      if (personalized.length > 0) return personalized;
      const starterProduct = listings.find((listing) => listing.type === "SALE") ?? listings[0];
      return starterProduct ? similarProducts(starterProduct, listings) : [];
    },
    [interactionHistory, listings],
  );

  function toggleSaved(id: number) {
    setInteractionHistory((current) => ({
      ...current,
      savedIds: current.savedIds.includes(id)
        ? current.savedIds.filter((savedId) => savedId !== id)
        : [id, ...current.savedIds],
    }));
    setSavedIds((current) => current.includes(id)
      ? current.filter((savedId) => savedId !== id)
      : [...current, id]);
  }

  function openListingDetails(listing: Listing) {
    setInteractionHistory((current) => ({
      ...current,
      viewedIds: [listing.id, ...current.viewedIds.filter((id) => id !== listing.id)].slice(0, 30),
    }));
    setSelectedListing(listing);
  }

  function applyMatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMatchPreferences({ category: matchCategory, size: matchSize });
    setMatchMode(true);
    setSavedOnly(false);
    setShowMatch(false);
    document.getElementById("discover")?.scrollIntoView({ behavior: "smooth" });
  }

  function resetCatalogFilters() {
    setQuery("");
    setCategory("");
    setAudience("");
    setBrandFilter("");
    setPriceRange("");
    setConditionFilter("");
    setSize("");
    setTab("ALL");
    setSavedOnly(false);
    setMatchMode(false);
    setShowMatch(false);
    setMatchCategory("");
    setMatchSize("");
    setMatchPreferences({ category: "", size: "" });
  }

  function clearFilters() {
    resetCatalogFilters();
    if (route.kind === "category") navigate("/");
  }

  const featuredListing = listings.find((listing) => listing.type === "SALE") ?? listings[0];
  const audienceCollections = audiences.flatMap((collectionAudience) => {
    const listing = listings.find((item) => item.type === "SALE" && item.audience === collectionAudience);
    return listing ? [{ audience: collectionAudience, listing }] : [];
  });

  function navigateToSection(sectionId: string) {
    if (route.kind === "messages" || (route.kind !== "home" && !document.getElementById(sectionId))) {
      navigate("/");
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
      }, 0);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
  }

  function openAuth(mode: AuthMode) {
    setAuthMode(mode);
    setAuthError("");
    setAuthOpen(true);
  }

  function openListingCreator() {
    if (!user) {
      openAuth("signin");
      setAuthError(t.authRequired);
      return;
    }
    setCreateOpen(true);
  }

  async function handleSignOut() {
    try {
      await signOut();
      setUser(null);
      setAuthError("");
    } catch (error) {
      setAuthError(getAuthErrorMessage(error, t));
    }

  }

  async function messageSeller(listing: Listing) {
    if (!user) {
      openAuth("signin");
      setAuthError(t.authRequiredMessage);
      return;
    }
    if (!listing.sellerUserId || listing.sellerUserId === user.id) return;
    setMessageError("");
    try {
      const conversation = await startConversation(listing.id);
      setSelectedListing(null);
      navigate(`/messages/${conversation.id}`);
    } catch (conversationError) {
      setMessageError(getErrorMessage(conversationError, t.conversationStartFailed, t.networkError));
    }
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="/" onClick={(event) => {
          event.preventDefault();
          navigate("/");
        }} aria-label={t.siteHome}>
          <span className="brand-mark"><Leaf size={18} strokeWidth={2.2} /></span>
          <span>re<span className="brand-colon">:</span>wear</span>
        </a>
        <nav className="main-nav" aria-label={t.mainNavigation}>
          <a
            className={route.kind === "messages" ? "" : "nav-active"}
            href="/#discover"
            onClick={(event) => {
              event.preventDefault();
              navigateToSection("discover");
            }}
          >
            {t.discover}
          </a>
          <a
            href="/#how-it-works"
            onClick={(event) => {
              event.preventDefault();
              navigateToSection("how-it-works");
            }}
          >
            {t.impact}
          </a>
          {user && (
            <a
              aria-current={route.kind === "messages" ? "page" : undefined}
              className={`messages-nav ${route.kind === "messages" ? "messages-nav-active" : ""}`}
              href="/messages"
              onClick={(event) => {
                event.preventDefault();
                navigate("/messages");
              }}
            >
              <MessageCircle size={16} /><span>{t.messagesNav}</span>
            </a>
          )}
        </nav>
        <div className="header-actions">
          <label className="language-control">
            <span className="sr-only">{t.language}</span>
            <select
              aria-label={t.language}
              onChange={(event) => setLanguage(parseLanguage(event.target.value))}
              value={language}
            >
              {languages.map((option) => (
                <option key={option} value={option}>{languageNames[option]}</option>
              ))}
            </select>
          </label>
          <button
            className={`saved-nav ${savedOnly ? "saved-nav-active" : ""}`}
            onClick={() => {
              setSavedOnly((current) => !current);
              setMatchMode(false);
              document.getElementById("discover")?.scrollIntoView({ behavior: "smooth" });
            }}
            type="button"
          >
            <Heart size={16} fill={savedOnly ? "currentColor" : "none"} />
            <span>{t.saved}</span>
            {savedIds.length > 0 && <span className="saved-count">{savedIds.length}</span>}
          </button>
          {user ? (
            <div className="account-actions">
              <span className="account-name"><UserRound size={15} /> {user.name}</span>
              <button className="text-button sign-out-button" onClick={() => void handleSignOut()} type="button">
                {t.signOut}
              </button>
            </div>
          ) : (
            <button
              className="button button-outline button-small auth-nav"
              disabled={authChecking}
              onClick={() => openAuth("signin")}
              type="button"
            >
              {t.authAction}
            </button>
          )}
          <button aria-label={t.listItem} className="button button-dark button-small" onClick={openListingCreator} title={t.listItem} type="button">
            <Plus size={16} /><span className="list-item-label">{t.listItem}</span>
          </button>
        </div>
      </header>

      {authError && <div className="auth-alert page-width" role="alert">{authError}</div>}
      {messageError && <div className="auth-alert page-width" role="alert">{messageError}</div>}

      <main id="top">
        {route.kind === "messages" ? (
          user ? (
            <MessagesPage
              conversationId={route.conversationId}
              language={language}
              navigate={navigate}
              onOpenProduct={(productId) => {
                const product = listings.find((listing) => listing.id === productId);
                if (product) openListingDetails(product);
              }}
              t={t}
              user={user}
            />
          ) : (
            <section className="messages-signin page-width">
              <h1>{t.messagesTitle}</h1>
              <p>{t.authRequiredMessage}</p>
              <button className="button button-dark" onClick={() => openAuth("signin")} type="button">{t.signIn}</button>
            </section>
          )
        ) : (
          <>
        {route.kind === "home" && (
        <section className="hero page-width">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-dot" /> {t.heroEyebrow}</p>
            <h1>{t.heroTitle}<br /><em>{t.heroTitleEmphasis}</em></h1>
            <p className="hero-description">
              {t.heroDescription}
            </p>
            <div className="hero-actions">
              <a className="button button-dark" href="#discover">{t.exploreEdit} <ArrowRight size={17} /></a>
              <button className="text-button" onClick={openListingCreator} type="button">
                {t.shareWardrobe} <ArrowDownRight size={16} />
              </button>
            </div>
            <div className="hero-note">
              <div className="avatar-stack" aria-hidden="true">
                <span>M</span><span>J</span><span>S</span>
              </div>
              <p><strong>{t.smallChoices}</strong><br />{t.communityTagline}</p>
            </div>
          </div>
          <div className="hero-visual">
            <img
              className="hero-image"
              src={resolveImageUrl(featuredListing?.imageUrl ?? null) ?? "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1200&q=85"}
              alt={t.heroImageAlt}
            />
            <div className="hero-image-wash" />
            <div className="hero-image-label">
              <span className="label-icon"><Leaf size={15} /></span>
              <span><strong>{t.wearItWell}</strong><small>{t.passItOn}</small></span>
            </div>
            <div className="hero-sticker">
              <span>{t.goodThings}</span><span>{t.things}</span><span>{t.goAround}</span>
              <ArrowDownRight size={17} />
            </div>
            <span className="hero-caption">{t.heroCaption}</span>
          </div>
        </section>
        )}

        {route.kind === "home" && <section className="ticker" aria-label={t.ourValues}>
          <div className="ticker-track">
            {Array.from({ length: 2 }, (_, row) => (
              <span className="ticker-row" key={row}>
                <span>{t.reduce}</span><Leaf size={15} /><span>{t.reuse}</span><Leaf size={15} />
                <span>{t.redesign}</span><Leaf size={15} /><span>{t.repeat}</span><Leaf size={15} />
                <span>{t.reduce}</span><Leaf size={15} /><span>{t.reuse}</span><Leaf size={15} />
                <span>{t.redesign}</span><Leaf size={15} /><Leaf size={15} />
              </span>
            ))}
          </div>
        </section>}

        {route.kind === "home" && (
          <section className="popular-categories page-width" aria-labelledby="popular-categories-title">
            <div className="popular-categories-heading">
              <div>
                <p className="eyebrow">{t.catalogEyebrow}</p>
                <h2 id="popular-categories-title">{t.popularCategories}</h2>
              </div>
            </div>
            <div className="popular-category-links">
              {popularSubcategories.map(({ category: itemCategory, subcategory }) => (
                <button
                  className="popular-category-link"
                  key={subcategory}
                  onClick={() => {
                    resetCatalogFilters();
                    navigate(categoryPath(itemCategory, subcategory));
                  }}
                  type="button"
                >
                  {t[subcategoryTranslationKeys[subcategory]]}
                  <ArrowRight size={14} />
                </button>
              ))}
            </div>
          </section>
        )}

        {route.kind === "home" && (
          <section className="recommendations-section page-width" aria-labelledby="ai-recommendations-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow"><Sparkles size={14} /> {t.aiEyebrow}</p>
                <h2 id="ai-recommendations-title">{t.aiRecommended}</h2>
              </div>
              <p className="section-aside">{interactionHistory.viewedIds.length || interactionHistory.savedIds.length
                ? t.aiDescription
                : t.aiStarterDescription}</p>
            </div>
            {aiRecommendations.length > 0 ? (
              <div className="listing-grid">
                {aiRecommendations.slice(0, 4).map((listing, index) => (
                  <ListingCard
                    isSaved={savedIds.includes(listing.id)}
                    audienceLabels={audienceLabels}
                    categoryLabels={categoryLabels}
                    conditionLabels={conditionLabels}
                    language={language}
                    key={listing.id}
                    listing={listing}
                    matchScore={0}
                    onOpen={() => openListingDetails(listing)}
                    onToggleSaved={() => toggleSaved(listing.id)}
                    priority={index < 2}
                    t={t}
                  />
                ))}
              </div>
            ) : (
              <p className="recommendations-empty">{t.aiEmpty}</p>
            )}
          </section>
        )}

        {route.kind === "home" && audienceCollections.length > 0 && (
          <section className="audience-collections page-width" aria-labelledby="audience-collections-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">{t.filterAudience}</p>
                <h2 id="audience-collections-title">{t.shopByAudience}</h2>
              </div>
            </div>
            <div className="audience-collection-grid">
              {audienceCollections.map(({ audience: collectionAudience, listing }) => {
                const imageUrl = resolveImageUrl(listing.imageUrl);
                const title = collectionAudience === "MENS"
                  ? t.mensFashion
                  : collectionAudience === "WOMENS" ? t.womensFashion : t.unisexFashion;
                return (
                  <button
                    aria-label={`${title}: ${listing.title}`}
                    className="audience-collection-card"
                    key={collectionAudience}
                    onClick={() => {
                      resetCatalogFilters();
                      setAudience(collectionAudience);
                      document.getElementById("discover")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    type="button"
                  >
                    <span className="audience-collection-image">
                      {imageUrl
                        ? <img alt="" loading="lazy" src={imageUrl} />
                        : <span className="image-placeholder"><Shirt size={28} /></span>}
                    </span>
                    <span className="audience-collection-copy">
                      <strong>{title}</strong>
                      <span>{listing.title}</span>
                      <span className="audience-collection-price">{formatPrice(listing.price, language)}</span>
                    </span>
                    <ArrowRight className="audience-collection-arrow" size={17} />
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <section className="catalog-section page-width" id="discover">
          <div className="section-heading">
            <div>
              <p className="eyebrow">{route.kind === "category" ? t.categoryPageDescription : t.catalogEyebrow}</p>
              <h2>{route.kind === "category"
                ? (route.subcategory
                  ? t[subcategoryTranslationKeys[route.subcategory]]
                  : categoryLabels[route.category])
                : <>{t.catalogTitle} <em>{t.catalogTitleEmphasis}</em></>}</h2>
            </div>
            <p className="section-aside">{t.catalogAside}</p>
          </div>

          <div className="catalog-toolbar">
            <div className="catalog-tabs" role="tablist" aria-label={t.listingType}>
              {([
                ["ALL", t.everything],
                ["SALE", t.tabSale],
                ["REDESIGN", t.tabRedesign],
              ] as const).map(([value, label]) => (
                <button
                  aria-selected={tab === value}
                  className={tab === value ? "catalog-tab tab-active" : "catalog-tab"}
                  key={value}
                  onClick={() => setTab(value)}
                  role="tab"
                  type="button"
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="filter-controls">
              <label className="search-field">
                <Search size={16} />
                <input
                  aria-label={t.searchListings}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t.searchPlaceholder}
                  value={query}
                />
              </label>
              <label className="select-field">
                <span className="sr-only">{t.filterCategory}</span>
                <select value={category} onChange={(event) => {
                  const value = event.target.value as ListingCategory | "";
                  if (value) {
                    resetCatalogFilters();
                    navigate(categoryPath(value));
                  }
                  else if (route.kind === "category") navigate("/");
                  else setCategory("");
                }}>
                  <option value="">{t.allCategories}</option>
                  {categories.map((item) => <option key={item} value={item}>{categoryLabels[item]}</option>)}
                </select>
              </label>
              <label className="select-field">
                <span className="sr-only">{t.filterAudience}</span>
                <select value={audience} onChange={(event) => setAudience(event.target.value as ListingAudience | "")}>
                  <option value="">{t.allAudiences}</option>
                  {audiences.map((item) => <option key={item} value={item}>{audienceLabels[item]}</option>)}
                </select>
              </label>
              <label className="select-field size-filter">
                <span className="sr-only">{t.filterSize}</span>
                <select value={size} onChange={(event) => setSize(event.target.value)}>
                  <option value="">{t.anySize}</option>
                  {["XS", "S", "M", "L", "XL", t.customSize].map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <button
                className={`match-button ${matchMode ? "match-active" : ""}`}
                onClick={() => setShowMatch((current) => !current)}
                type="button"
              >
                <Sparkles size={16} /> {t.matchMe}
              </button>
            </div>
            <div className="filter-controls filter-controls-secondary">
              <label className="search-field brand-filter">
                <span className="sr-only">{t.filterBrand}</span>
                <input
                  aria-label={t.filterBrand}
                  onChange={(event) => setBrandFilter(event.target.value)}
                  placeholder={t.brandFilterPlaceholder}
                  value={brandFilter}
                />
              </label>
              <label className="select-field">
                <span className="sr-only">{t.filterPrice}</span>
                <select aria-label={t.filterPrice} onChange={(event) => setPriceRange(event.target.value as PriceRange)} value={priceRange}>
                  <option value="">{t.allPrices}</option>
                  <option value="under-20000">{t.under20k}</option>
                  <option value="20000-50000">{t.price20to50k}</option>
                  <option value="over-50000">{t.over50k}</option>
                </select>
              </label>
              <label className="select-field">
                <span className="sr-only">{t.filterCondition}</span>
                <select
                  aria-label={t.filterCondition}
                  onChange={(event) => setConditionFilter(event.target.value as Listing["condition"] | "")}
                  value={conditionFilter}
                >
                  <option value="">{t.allConditions}</option>
                  {conditions.map((item) => <option key={item} value={item}>{conditionLabels[item]}</option>)}
                </select>
              </label>
            </div>
          </div>

          <nav className="audience-links" aria-label={t.filterAudience}>
            {audiences.map((item) => (
              <button
                className={`audience-link ${audience === item ? "audience-link-active" : ""}`}
                key={item}
                onClick={() => setAudience((current) => current === item ? "" : item)}
                type="button"
              >
                {audienceLabels[item]}
              </button>
            ))}
          </nav>

          <nav className="category-links" aria-label={t.filterCategory}>
            {categories.map((item) => (
              <div className="category-link-group" key={item}>
                <button
                  className={`category-link ${route.kind === "category" && route.category === item && !route.subcategory ? "category-link-active" : ""}`}
                  onClick={() => {
                    resetCatalogFilters();
                    navigate(categoryPath(item));
                  }}
                  type="button"
                >
                  {categoryLabels[item]}
                </button>
                {subcategories[item].map((subitem) => (
                  <button
                    className={`category-link category-link-sub ${route.kind === "category" && route.subcategory === subitem ? "category-link-active" : ""}`}
                    key={subitem}
                    onClick={() => {
                      resetCatalogFilters();
                      navigate(categoryPath(item, subitem));
                    }}
                    type="button"
                  >
                    {t[subcategoryTranslationKeys[subitem]]}
                  </button>
                ))}
              </div>
            ))}
          </nav>

          {showMatch && (
            <form className="match-panel" onSubmit={applyMatch}>
              <div className="match-panel-copy">
                <span className="match-icon"><Sparkles size={17} /></span>
                <span><strong>{t.matchTitle}</strong><small>{t.matchDescription}</small></span>
              </div>
              <label>
                <span>{t.lookingFor}</span>
                <select value={matchCategory} onChange={(event) => setMatchCategory(event.target.value as ListingCategory | "")}>
                  <option value="">{t.allCategories}</option>
                  {categories.map((item) => <option key={item} value={item}>{categoryLabels[item]}</option>)}
                </select>
              </label>
              <label>
                <span>{t.mySize}</span>
                <select value={matchSize} onChange={(event) => setMatchSize(event.target.value)}>
                  <option value="">{t.anySize}</option>
                  {["XS", "S", "M", "L", "XL"].map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <button className="button button-dark button-small" disabled={!matchCategory && !matchSize} type="submit">
                {t.showMatches} <ArrowRight size={15} />
              </button>
            </form>
          )}

          {error && (
            <div className="notice notice-error" role="alert">
              <div><strong>{t.catalogUnavailable}</strong><p>{error}</p></div>
              <button className="text-button" onClick={() => void loadListings()} type="button">{t.tryAgain}</button>
            </div>
          )}

          {loading ? (
            <div className="catalog-status"><LoaderCircle className="spin" size={24} /><span>{t.loadingCatalog}</span></div>
          ) : !error && filteredListings.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon"><Shirt size={23} /></span>
              <h3>{matchMode ? t.noMatches : savedOnly ? t.savedEmpty : listings.length ? t.noProductsFound : t.catalogEmpty}</h3>
              <p>{matchMode ? t.tryAnotherFilter : savedOnly ? t.savedHint : listings.length ? t.tryAnotherFilter : t.firstListing}</p>
              <button className="text-button" onClick={clearFilters} type="button">{t.showEverything} <ArrowRight size={15} /></button>
            </div>
          ) : (
            <>
              <div className="results-meta">
                <span>{savedOnly ? t.savedEdit : matchMode ? t.yourMatches : t.freshlyFound} <b>{filteredListings.length}</b></span>
                {matchMode && <button className="clear-match" onClick={() => setMatchMode(false)} type="button">{t.clearMatches} <X size={13} /></button>}
                {(query || category || audience || brandFilter || priceRange || conditionFilter || size || savedOnly) && (
                  <button className="clear-match" onClick={clearFilters} type="button">{t.clearFilters} <X size={13} /></button>
                )}
              </div>
              <div className="listing-grid">
                {filteredListings.slice(0, visibleListingCount).map((listing, index) => (
                  <ListingCard
                    isSaved={savedIds.includes(listing.id)}
                    categoryLabels={categoryLabels}
                    conditionLabels={conditionLabels}
                    language={language}
                    key={listing.id}
                    listing={listing}
                    matchScore={matchMode ? (listing.category === matchPreferences.category ? 2 : 0)
                      + (listing.size.toLowerCase() === matchPreferences.size.toLowerCase() ? 2 : listing.size.toLowerCase() === "custom" ? 1 : 0) : 0}
                    onOpen={() => openListingDetails(listing)}
                    audienceLabels={audienceLabels}
                    onToggleSaved={() => toggleSaved(listing.id)}
                    priority={index < 3}
                    t={t}
                  />
                ))}
              </div>
              {filteredListings.length > visibleListingCount && (
                <button
                  className="button button-outline load-more-button"
                  onClick={() => setVisibleListingCount((count) => count + 12)}
                  type="button"
                >
                  {t.showMoreProducts} <ArrowDownRight size={15} />
                </button>
              )}
            </>
          )}

          <div className="catalog-footnote">
            <span><Leaf size={15} /> {t.catalogFootnote}</span>
            <button className="text-button" onClick={openListingCreator} type="button">{t.sharePrompt} <ArrowRight size={15} /></button>
          </div>
        </section>

        {route.kind === "home" && <section className="impact-section" id="how-it-works">
          <div className="impact-content page-width">
            <div className="impact-copy">
              <p className="eyebrow eyebrow-light"><span className="eyebrow-dot" /> {t.circleEyebrow}</p>
              <h2>{t.impactTitle}<br /><em>{t.impactTitleEmphasis}</em></h2>
              <p>{t.impactDescription}</p>
              <a className="button button-light" href="#discover">{t.exploreCommunity} <ArrowRight size={16} /></a>
            </div>
            <div className="impact-steps">
              <div className="impact-step"><span>01</span><div><h3>{t.findPiece}</h3><p>{t.findPieceDescription}</p></div><Shirt size={20} /></div>
              <div className="impact-step"><span>02</span><div><h3>{t.passAlong}</h3><p>{t.passAlongDescription}</p></div><ArrowRight size={20} /></div>
              <div className="impact-step"><span>03</span><div><h3>{t.makeItNew}</h3><p>{t.makeItNewDescription}</p></div><Sparkles size={20} /></div>
            </div>
          </div>
          <span className="impact-decoration" aria-hidden="true">RE:USE</span>
        </section>}
          </>
        )}
      </main>

      <footer className="site-footer page-width">
        <a className="brand" href="#top"><span className="brand-mark"><Leaf size={17} /></span><span>re<span className="brand-colon">:</span>wear</span></a>
        <p>{t.footerLine} <span>© 2026 RE:WEAR</span></p>
        <a href="#top" className="footer-top">{t.backToTop} <ArrowDownRight size={14} /></a>
      </footer>

      {authOpen && (
        <AuthDialog
          mode={authMode}
          onAuthenticated={(authenticatedUser) => {
            setUser(authenticatedUser);
            setAuthOpen(false);
            setAuthError("");
          }}
          onClose={() => setAuthOpen(false)}
          onModeChange={setAuthMode}
          t={t}
        />
      )}
      {createOpen && user && <CreateListingDialog audienceLabels={audienceLabels} categoryLabels={categoryLabels} conditionLabels={conditionLabels} user={user} onClose={() => setCreateOpen(false)} onCreated={(listing) => {
        setListings((current) => [listing, ...current]);
        setCreateOpen(false);
        navigate("/");
        setTab("ALL");
        setCategory("");
        setAudience("");
        setSize("");
        setSavedOnly(false);
        setMatchMode(false);
        setError("");
      }} t={t} />}
      {selectedListing && (
        <ListingDetailsDialog
          audienceLabels={audienceLabels}
          categoryLabels={categoryLabels}
          conditionLabels={conditionLabels}
          isSaved={savedIds.includes(selectedListing.id)}
          language={language}
          listing={selectedListing}
          similarListings={similarProducts(selectedListing, listings)}
          onOpenListing={openListingDetails}
          onClose={() => setSelectedListing(null)}
          onMessageSeller={() => void messageSeller(selectedListing)}
          currentUserId={user?.id ?? null}
          onToggleSaved={() => toggleSaved(selectedListing.id)}
          onToggleSavedListing={toggleSaved}
          savedIds={savedIds}
          t={t}
        />
      )}
    </div>
  );
}

function AuthDialog({
  mode,
  onClose,
  onAuthenticated,
  onModeChange,
  t,
}: {
  mode: AuthMode;
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
  onModeChange: (mode: AuthMode) => void;
  t: typeof translations.en;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const user = mode === "signup"
        ? await signUp(name.trim(), email.trim(), password)
        : await signIn(email.trim(), password);
      onAuthenticated(user);
    } catch (submitError) {
      setError(getAuthErrorMessage(submitError, t));
    } finally {
      setSubmitting(false);
    }
  }

  function changeMode(nextMode: AuthMode) {
    setError("");
    onModeChange(nextMode);
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section aria-labelledby="auth-title" aria-modal="true" className="dialog-card auth-dialog" role="dialog">
        <div className="dialog-header">
          <div>
            <p className="eyebrow">RE:WEAR</p>
            <h2 id="auth-title">{mode === "signin" ? t.signInTitle : t.signUpTitle}</h2>
          </div>
          <button aria-label={t.closeDialog} className="dialog-close" onClick={onClose} type="button"><X size={19} /></button>
        </div>
        <p className="dialog-intro">{t.authDescription}</p>
        <form className="listing-form auth-form" onSubmit={handleSubmit}>
          {mode === "signup" && (
            <label className="form-wide">{t.authName}
              <input
                autoComplete="name"
                maxLength={80}
                onChange={(event) => setName(event.target.value)}
                required
                value={name}
              />
            </label>
          )}
          <label className="form-wide">{t.authEmail}
            <input
              autoComplete="email"
              maxLength={320}
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <label className="form-wide">{t.authPassword}
            <input
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              maxLength={128}
              minLength={8}
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>
          {mode === "signup" && <span className="password-hint form-wide">{t.passwordHint}</span>}
          {error && <p className="form-error form-wide" role="alert">{error}</p>}
          <button className="button button-dark form-wide submit-button" disabled={submitting} type="submit">
            {submitting
              ? <><LoaderCircle className="spin" size={17} /> {mode === "signin" ? t.signingIn : t.signingUp}</>
              : mode === "signin" ? t.submitSignIn : t.submitSignUp}
          </button>
        </form>
        <button
          className="text-button auth-switch"
          onClick={() => changeMode(mode === "signin" ? "signup" : "signin")}
          type="button"
        >
          {mode === "signin" ? t.switchToSignUp : t.switchToSignIn}
        </button>
      </section>
    </div>
  );
}

function ListingCard({
  listing,
  isSaved,
  matchScore,
  priority,
  audienceLabels,
  categoryLabels,
  conditionLabels,
  language,
  t,
  onOpen,
  onToggleSaved,
}: {
  listing: Listing;
  isSaved: boolean;
  matchScore: number;
  priority: boolean;
  audienceLabels: Record<ListingAudience, string>;
  categoryLabels: Record<ListingCategory, string>;
  conditionLabels: Record<Listing["condition"], string>;
  language: Language;
  t: typeof translations.en;
  onOpen: () => void;
  onToggleSaved: () => void;
}) {
  const imageUrl = resolveImageUrl(listing.imageUrl);

  return (
    <article className="listing-card">
      <div className="listing-image-wrap">
        <button className="listing-image-button" onClick={onOpen} type="button" aria-label={`${t.listingView}: ${listing.title}`}>
          {imageUrl
            ? <img alt={listing.title} className="listing-image" loading={priority ? "eager" : "lazy"} src={imageUrl} />
            : <span className="image-placeholder"><Shirt size={34} /></span>}
        </button>
        <span className={`listing-type ${listing.type === "REDESIGN" ? "type-redesign" : ""}`}>
          {listing.type === "REDESIGN" ? t.designerService : t.preLoved}
        </span>
        <button
          aria-label={isSaved ? t.removeSaved : t.saveListing}
          aria-pressed={isSaved}
          className={`favorite-button ${isSaved ? "favorite-active" : ""}`}
          onClick={onToggleSaved}
          type="button"
        >
          <Heart size={17} fill={isSaved ? "currentColor" : "none"} />
        </button>
        {matchScore > 0 && <span className="match-score"><Sparkles size={12} /> {matchScore * 25}% {t.fit}</span>}
      </div>
      <div className="listing-info">
        <div className="listing-kicker">
          <span>
            {listing.subcategory ? t[subcategoryTranslationKeys[listing.subcategory]] : categoryLabels[listing.category]}
            {listing.audience && <span className="listing-audience-label"> · {audienceLabels[listing.audience]}</span>}
          </span>
          <span>{conditionLabels[listing.condition]}</span>
        </div>
        <button className="listing-title" onClick={onOpen} type="button">{listing.title}</button>
        <div className="listing-meta">
          <span>{t.sizeLabel} {listing.size}</span>
          {listing.brand && <><span className="meta-dot" /><span>{listing.brand}</span></>}
          <span className="meta-dot" /><span><MapPin size={12} /> {listing.location}</span>
        </div>
        <div className="listing-bottom"><span className="listing-price">{formatPrice(listing.price, language)}</span><span className="listing-seller">{t.by} {listing.sellerName}</span></div>
      </div>
    </article>
  );
}

function CreateListingDialog({
  onClose,
  onCreated,
  audienceLabels,
  categoryLabels,
  conditionLabels,
  user,
  t,
}: {
  onClose: () => void;
  onCreated: (listing: Listing) => void;
  audienceLabels: Record<ListingAudience, string>;
  categoryLabels: Record<ListingCategory, string>;
  conditionLabels: Record<Listing["condition"], string>;
  user: AuthUser;
  t: typeof translations.en;
}) {
  const [draft, setDraft] = useState<ListingDraft>(() => ({ ...emptyDraft, sellerName: user.name }));
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const imageInputRef = useRef<HTMLInputElement>(null);
  const previewUrl = useMemo(
    () => selectedImage ? URL.createObjectURL(selectedImage) : "",
    [selectedImage],
  );

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function updateDraft<Key extends keyof ListingDraft>(key: Key, value: ListingDraft[Key]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFormError("");
    try {
      const imageUrl = selectedImage ? await uploadImage(selectedImage) : "";
      const listing = await createListing({ ...draft, sellerName: user.name, imageUrl });
      onCreated(listing);
    } catch (submitError) {
      setFormError(getErrorMessage(submitError, t.listingSaveFailed, t.networkError));
    } finally {
      setSubmitting(false);
    }
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const image = event.target.files?.[0] ?? null;
    setFormError("");
    if (image && image.size > 5 * 1024 * 1024) {
      setSelectedImage(null);
      event.target.value = "";
      setFormError(t.chooseSmallImage);
      return;
    }
    if (image && !["image/jpeg", "image/png", "image/gif", "image/webp"].includes(image.type)) {
      setSelectedImage(null);
      event.target.value = "";
      setFormError(t.chooseSupportedImage);
      return;
    }
    setSelectedImage(image);
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section aria-labelledby="create-title" aria-modal="true" className="dialog-card create-dialog" role="dialog">
        <div className="dialog-header">
          <div><p className="eyebrow">{t.passItOnEyebrow}</p><h2 id="create-title">{t.createTitle} <em>{t.createTitleEmphasis}</em></h2></div>
          <button aria-label={t.closeDialog} className="dialog-close" onClick={onClose} type="button"><X size={19} /></button>
        </div>
        <p className="dialog-intro">{t.createDescription}</p>
        <form className="listing-form" onSubmit={handleSubmit}>
          <label className="form-wide">{t.hereTo}
            <select onChange={(event) => updateDraft("type", event.target.value as ListingType)} value={draft.type}>
              <option value="SALE">{t.passAlongPiece}</option>
              <option value="REDESIGN">{t.offerRedesign}</option>
            </select>
          </label>
          <label className="form-wide">{t.listingTitle}
            <input maxLength={120} onChange={(event) => updateDraft("title", event.target.value)} placeholder={t.listingTitlePlaceholder} required value={draft.title} />
          </label>
          <label>{t.description}
            <textarea maxLength={1000} onChange={(event) => updateDraft("description", event.target.value)} placeholder={t.descriptionPlaceholder} required rows={3} value={draft.description} />
          </label>
          <label>{t.priceKrw}
            <input min="0" onChange={(event) => updateDraft("price", Number(event.target.value))} required step="1000" type="number" value={draft.price} />
          </label>
          <label>{t.category}
            <select onChange={(event) => {
              const nextCategory = event.target.value as ListingCategory;
              setDraft((current) => ({ ...current, category: nextCategory, subcategory: null }));
            }} value={draft.category}>
              {categories.map((item) => <option key={item} value={item}>{categoryLabels[item]}</option>)}
            </select>
          </label>
          <label>{t.subcategory}
            <select
              onChange={(event) => updateDraft("subcategory", (event.target.value || null) as ListingSubcategory | null)}
              value={draft.subcategory ?? ""}
            >
              <option value="">{t.noSubcategory}</option>
              {subcategories[draft.category].map((item) => (
                <option key={item} value={item}>{t[subcategoryTranslationKeys[item]]}</option>
              ))}
            </select>
          </label>
          <label>{t.audience}
            <select onChange={(event) => updateDraft("audience", event.target.value as ListingAudience)} value={draft.audience}>
              {audiences.map((item) => <option key={item} value={item}>{audienceLabels[item]}</option>)}
            </select>
          </label>
          <label>{t.brand} <span className="optional-label">{t.optional}</span>
            <input maxLength={80} onChange={(event) => updateDraft("brand", event.target.value)} placeholder={t.brandPlaceholder} value={draft.brand} />
          </label>
          <label>{t.color} <span className="optional-label">{t.optional}</span>
            <input maxLength={50} onChange={(event) => updateDraft("color", event.target.value)} placeholder={t.colorPlaceholder} value={draft.color} />
          </label>
          <label>{t.size}
            <input maxLength={16} onChange={(event) => updateDraft("size", event.target.value)} placeholder={t.sizePlaceholder} required value={draft.size} />
          </label>
          <label>{t.condition}
            <select onChange={(event) => updateDraft("condition", event.target.value as Listing["condition"])} value={draft.condition}>
              {conditions.map((item) => <option key={item} value={item}>{conditionLabels[item]}</option>)}
            </select>
          </label>
          <label>{t.location}
            <input maxLength={100} onChange={(event) => updateDraft("location", event.target.value)} required value={draft.location} />
          </label>
          <label className="form-wide image-upload-field">{t.photo} <span className="optional-label">{t.photoOptional}</span>
            <input accept="image/jpeg,image/png,image/gif,image/webp" onChange={handleImageChange} ref={imageInputRef} type="file" />
          </label>
          {previewUrl && (
            <div className="image-preview form-wide">
              <img alt={t.selectedPhotoAlt} src={previewUrl} />
              <div>
                <strong>{selectedImage?.name}</strong>
                <span>{selectedImage ? `${(selectedImage.size / (1024 * 1024)).toFixed(2)} MB` : ""}</span>
                <button className="text-button" onClick={() => {
                  setSelectedImage(null);
                  if (imageInputRef.current) imageInputRef.current.value = "";
                }} type="button">{t.removePhoto} <X size={13} /></button>
              </div>
            </div>
          )}
          {formError && <p className="form-error form-wide" role="alert">{formError}</p>}
          <button className="button button-dark form-wide submit-button" disabled={submitting} type="submit">
            {submitting ? <><LoaderCircle className="spin" size={17} /> {t.savingListing}</> : <>{t.addToEdit} <ArrowRight size={16} /></>}
          </button>
        </form>
      </section>
    </div>
  );
}

function ListingDetailsDialog({
  listing,
  similarListings,
  isSaved,
  onClose,
  onToggleSaved,
  categoryLabels,
  conditionLabels,
  language,
  currentUserId,
  onMessageSeller,
  onOpenListing,
  onToggleSavedListing,
  savedIds,
  audienceLabels,
  t,
}: {
  listing: Listing;
  similarListings: Listing[];
  isSaved: boolean;
  onClose: () => void;
  onToggleSaved: () => void;
  categoryLabels: Record<ListingCategory, string>;
  conditionLabels: Record<Listing["condition"], string>;
  language: Language;
  currentUserId: number | null;
  onMessageSeller: () => void;
  onOpenListing: (listing: Listing) => void;
  onToggleSavedListing: (id: number) => void;
  savedIds: number[];
  audienceLabels: Record<ListingAudience, string>;
  t: typeof translations.en;
}) {
  const imageUrl = resolveImageUrl(listing.imageUrl);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section aria-labelledby="details-title" aria-modal="true" className="dialog-card details-dialog" role="dialog">
        <button aria-label={t.closeDialog} className="dialog-close details-close" onClick={onClose} type="button"><X size={19} /></button>
        <div className="details-image">
          {imageUrl ? <img alt="" src={imageUrl} /> : <span className="image-placeholder"><Shirt size={36} /></span>}
          <span className={`listing-type ${listing.type === "REDESIGN" ? "type-redesign" : ""}`}>
            {listing.type === "REDESIGN" ? t.designerService : t.preLoved}
          </span>
        </div>
        <div className="details-copy">
          <p className="eyebrow">
            {listing.subcategory ? t[subcategoryTranslationKeys[listing.subcategory]] : categoryLabels[listing.category]}
            {listing.audience && ` · ${audienceLabels[listing.audience]}`}
            {` · ${conditionLabels[listing.condition]}`}
          </p>
          <h2 id="details-title">{listing.title}</h2>
          <p className="details-description">{listing.description}</p>
          {(listing.brand || listing.color) && (
            <div className="details-meta">
              {listing.brand && <span>{t.brand}: {listing.brand}</span>}
              {listing.color && <span>{t.color}: {listing.color}</span>}
            </div>
          )}
          <div className="details-meta"><span>{t.sizeLabel} {listing.size}</span><span><MapPin size={14} /> {listing.location}</span><span>{t.by} {listing.sellerName}</span></div>
          <div className="details-bottom">
            <strong>{formatPrice(listing.price, language)}</strong>
            <div className="details-actions">
              <button className={`button ${isSaved ? "button-saved" : "button-outline"}`} onClick={onToggleSaved} type="button">
                {isSaved ? <><Check size={16} /> {t.detailsSaved}</> : <><Heart size={16} /> {t.saveForLater}</>}
              </button>
              {listing.sellerUserId && listing.sellerUserId !== currentUserId && (
                <button className="button button-dark" onClick={onMessageSeller} type="button">
                  <MessageCircle size={16} /> {t.contactSeller}
                </button>
              )}
            </div>
          </div>
          {!listing.sellerUserId && <p className="contact-note">{t.sellerUnavailable}</p>}
          {listing.sellerUserId && listing.sellerUserId === currentUserId && <p className="contact-note">{t.sellerOwnListing}</p>}
        </div>
        {similarListings.length > 0 && (
          <section className="similar-products-section" aria-labelledby="similar-products-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">{t.aiEyebrow}</p>
                <h3 id="similar-products-title">{t.similarProducts}</h3>
              </div>
            </div>
            <div className="listing-grid">
              {similarListings.map((similar, index) => (
                <ListingCard
                  audienceLabels={audienceLabels}
                  categoryLabels={categoryLabels}
                  conditionLabels={conditionLabels}
                  isSaved={savedIds.includes(similar.id)}
                  language={language}
                  key={similar.id}
                  listing={similar}
                  matchScore={0}
                  onOpen={() => onOpenListing(similar)}
                  onToggleSaved={() => onToggleSavedListing(similar.id)}
                  priority={index < 2}
                  t={t}
                />
              ))}
            </div>
          </section>
        )}
      </section>
    </div>
  );
}

function MessagesPage({
  user,
  conversationId,
  language,
  navigate,
  onOpenProduct,
  t,
}: {
  user: AuthUser;
  conversationId?: number;
  language: Language;
  navigate: (path: string) => void;
  onOpenProduct: (productId: number) => void;
  t: typeof translations.en;
}) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const activeConversation = conversations.find((conversation) => conversation.id === conversationId) ?? null;

  useEffect(() => {
    let active = true;
    async function refreshConversations() {
      try {
        const result = await getConversations();
        if (active) {
          setConversations(result);
          setError("");
        }
      } catch (loadError) {
        if (active) setError(getErrorMessage(loadError, t.messageLoadFailed, t.networkError));
      } finally {
        if (active) setLoading(false);
      }
    }
    void refreshConversations();
    const interval = window.setInterval(() => void refreshConversations(), 10_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [t.messageLoadFailed, t.networkError]);

  useEffect(() => {
    let active = true;
    setMessages([]);
    if (!conversationId) return () => { active = false; };
    const activeConversationId = conversationId;

    async function refreshMessages() {
      try {
        await markConversationRead(activeConversationId);
        const result = await getMessages(activeConversationId);
        if (active) {
          setMessages(result);
          setConversations((current) => current.map((conversation) =>
            conversation.id === activeConversationId
              ? { ...conversation, unreadCount: 0 }
              : conversation,
          ));
          setError("");
          messagesEndRef.current?.scrollIntoView({ block: "end" });
        }
      } catch (loadError) {
        if (active) setError(getErrorMessage(loadError, t.messageLoadFailed, t.networkError));
      }
    }
    void refreshMessages();
    const interval = window.setInterval(() => void refreshMessages(), 5_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [conversationId, t.messageLoadFailed, t.networkError]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!conversationId || !draft.trim() || sending) {
      if (!draft.trim()) setError(t.messageRequired);
      return;
    }
    setSending(true);
    setError("");
    try {
      const sent = await sendMessage(conversationId, draft.trim());
      setMessages((current) => [...current, sent]);
      setDraft("");
      const updatedConversations = await getConversations();
      setConversations(updatedConversations);
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    } catch (sendError) {
      setError(getErrorMessage(sendError, t.messageSendFailed, t.networkError));
    } finally {
      setSending(false);
    }
  }

  const dateFormatter = new Intl.DateTimeFormat(languageLocales[language], {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <section className="messages-page page-width">
      <header className="messages-heading">
        <p className="eyebrow">{t.messagesNav}</p>
        <h1>{t.messagesTitle}</h1>
        <p>{t.messagesDescription}</p>
      </header>
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      <div className="messages-layout">
        <aside className="conversation-list" aria-label={t.messagesTitle}>
          {loading ? (
            <div className="conversation-empty"><LoaderCircle className="spin" size={20} /> {t.loadingMessages}</div>
          ) : conversations.length === 0 ? (
            <div className="conversation-empty conversation-empty-action">
              <p>{t.messagesEmpty}</p>
              <button className="text-button" onClick={() => navigate("/")} type="button">{t.browseProducts} <ArrowRight size={14} /></button>
            </div>
          ) : conversations.map((conversation) => (
            <a
              aria-current={conversation.id === conversationId ? "page" : undefined}
              className={`conversation-link ${conversation.id === conversationId ? "conversation-link-active" : ""}`}
              href={`/messages/${conversation.id}`}
              key={conversation.id}
              onClick={(event) => {
                event.preventDefault();
                navigate(`/messages/${conversation.id}`);
              }}
            >
              <span className="conversation-avatar"><MessageCircle size={17} /></span>
              <span className="conversation-summary">
                <span className="conversation-title-row">
                  <strong>{conversation.otherParticipant.name}</strong>
                  {conversation.unreadCount > 0 && (
                    <span
                      aria-label={`${conversation.unreadCount} ${t.unreadMessages}`}
                      className="conversation-unread"
                    >
                      {conversation.unreadCount}
                    </span>
                  )}
                  <time dateTime={conversation.lastMessage?.createdAt ?? conversation.updatedAt}>
                    {dateFormatter.format(new Date(conversation.lastMessage?.createdAt ?? conversation.updatedAt))}
                  </time>
                </span>
                <span className="conversation-product">{conversation.product.title}</span>
                <span className="conversation-last-message">
                  {conversation.lastMessage?.content ?? t.conversationNoMessages}
                </span>
              </span>
            </a>
          ))}
        </aside>
        <section className="chat-panel" aria-label={activeConversation?.product.title ?? t.messagesTitle}>
          {activeConversation ? (
            <>
              <header className="chat-header">
                <div className="chat-product-image">
                  {resolveImageUrl(activeConversation.product.imageUrl)
                    ? <img src={resolveImageUrl(activeConversation.product.imageUrl) ?? ""} alt="" />
                    : <Shirt size={19} />}
                </div>
                <div>
                  <strong>{activeConversation.otherParticipant.name}</strong>
                  <button
                    aria-label={t.viewProduct}
                    className="chat-product-link"
                    onClick={() => onOpenProduct(activeConversation.product.id)}
                    type="button"
                  >
                    {activeConversation.product.title} · {formatPrice(activeConversation.product.price, language)}
                  </button>
                </div>
              </header>
              <div className="chat-history" aria-live="polite">
                {messages.length === 0 ? (
                  <div className="chat-empty conversation-no-messages">{t.conversationNoMessages}</div>
                ) : messages.map((message) => {
                  const isOwnMessage = message.senderId === user.id;
                  return (
                    <article className={`chat-message ${isOwnMessage ? "chat-message-own" : ""}`} key={message.id}>
                      <div className="chat-message-meta">
                        <strong>{isOwnMessage ? t.you : message.senderName}</strong>
                        <time dateTime={message.createdAt}>{dateFormatter.format(new Date(message.createdAt))}</time>
                      </div>
                      <p>{message.content}</p>
                    </article>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
              <form className="chat-compose" onSubmit={(event) => void handleSubmit(event)}>
                <label className="sr-only" htmlFor="chat-message">{t.messagePlaceholder}</label>
                <textarea
                  id="chat-message"
                  maxLength={2000}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={t.messagePlaceholder}
                  required
                  rows={2}
                  value={draft}
                />
                <button className="button button-dark" disabled={sending || !draft.trim()} type="submit">
                  {sending ? <LoaderCircle className="spin" size={16} /> : <Send size={16} />}
                  {t.sendMessage}
                </button>
              </form>
            </>
          ) : (
            <div className="chat-empty">
              <span className="empty-icon"><MessageCircle size={23} /></span>
              <p>{conversations.length > 0 ? t.selectConversation : t.messagesEmpty}</p>
            </div>
          )}
        </section>
      </div>
    </section>
  );
}

export default App;
