import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { initAnalytics, trackPageChange, updatePageView, trackEvent } from "../utils/analytics";
import { metaPageView } from "../utils/metaPixel";
import { startPageInteraction } from "../utils/pageInteraction";

export default function AnalyticsTracker() {
  const location = useLocation();
  const currentPathRef = useRef(location.pathname);
  const maxScrollDepthRef = useRef(0);
  // Only the time the page is on screen counts, not a tab left open behind others
  const startTimeRef = useRef(Date.now());
  const shownForRef = useRef(0);
  const firstPageRef = useRef(true);
  const secondsShown = () =>
    Math.round((shownForRef.current + (startTimeRef.current ? Date.now() - startTimeRef.current : 0)) / 1000);

  useEffect(() => {
    // 1. Initialize analytics IDs and geo lookup
    initAnalytics();

    // 2. Dynamically load Microsoft Clarity
    const clarityId = import.meta.env.VITE_CLARITY_PROJECT_ID || "xbj2we9di2";
    if (clarityId) {
      if (!window.clarity) {
        (function(c,l,a,r,i,t,y){
          c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
          t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
          y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
        })(window,document,"clarity","script",clarityId);
        
        if (import.meta.env.DEV) {
          console.log(`[Analytics Debug] Microsoft Clarity loaded dynamically with project ID: ${clarityId}`);
        }
      }
    } else if (import.meta.env.DEV) {
      console.warn("[Analytics Debug] Missing environment variable VITE_CLARITY_PROJECT_ID. Microsoft Clarity was not initialized.");
    }

    // 3. Dynamically load Google Tag Manager
    const gtmId = import.meta.env.VITE_GTM_ID || "GTM-WCKPX3JJ";
    if (gtmId) {
      // Check if GTM is already initialized or script is already present
      if (!window.google_tag_manager) {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
        const f = document.getElementsByTagName("script")[0];
        const j = document.createElement("script");
        j.async = true;
        j.src = "https://www.googletagmanager.com/gtm.js?id=" + gtmId;
        if (f && f.parentNode) {
          f.parentNode.insertBefore(j, f);
        } else {
          document.head.appendChild(j);
        }
        
        if (import.meta.env.DEV) {
          console.log(`[Analytics Debug] Google Tag Manager loaded dynamically with container: ${gtmId}`);
        }
      }
    } else if (import.meta.env.DEV) {
      console.warn("[Analytics Debug] Missing environment variable VITE_GTM_ID. GTM was not initialized.");
    }

    // 3b. Dynamically load Google Tag (gtag.js) - configured with Google Ads & GA4
    const ga4Id = import.meta.env.VITE_GA4_MEASUREMENT_ID || "G-JV6G65QVLJ";
    const adsId = import.meta.env.VITE_GOOGLE_ADS_ID || "AW-17166473673";
    // A second GA4 property. It gets the same page views and events as the first one.
    const ga4SecondId = import.meta.env.VITE_GA4_SECOND_MEASUREMENT_ID || "G-G1DBBL4HC2";
    const ga4Ids = [ga4Id, ga4SecondId].filter((id, i, ids) => id && ids.indexOf(id) === i);

    if (import.meta.env.DEV) {
      if (!import.meta.env.VITE_GOOGLE_ADS_ID) {
        console.warn("[Analytics Debug] Missing environment variable VITE_GOOGLE_ADS_ID. Falling back to default: AW-17166473673");
      }
      if (!import.meta.env.VITE_GA4_MEASUREMENT_ID) {
        console.warn("[Analytics Debug] Missing environment variable VITE_GA4_MEASUREMENT_ID. Falling back to default: G-JV6G65QVLJ");
      }
    }

    if (adsId || ga4Id) {
      if (!window.gtag) {
        window.dataLayer = window.dataLayer || [];
        window.gtag = function() { window.dataLayer.push(arguments); };
        window.gtag("js", new Date());

        // Configure Google Ads first (primary script destination)
        if (adsId) {
          window.gtag("config", adsId);
        }
        
        // Configure GA4 with send_page_view disabled to prevent duplicate page views on load
        ga4Ids.forEach((id) => window.gtag("config", id, { send_page_view: false }));

        const f = document.getElementsByTagName("script")[0];
        const j = document.createElement("script");
        j.async = true;
        // Make sure Google Ads AW-17166473673 is loaded as the main tag ID
        const mainTagId = adsId || ga4Id;
        j.src = "https://www.googletagmanager.com/gtag/js?id=" + mainTagId;
        
        j.onload = () => {
          if (import.meta.env.DEV) {
            console.log(`[Analytics Debug] Google tag script loaded successfully from: ${j.src}`);
          }
        };

        if (f && f.parentNode) {
          f.parentNode.insertBefore(j, f);
        } else {
          document.head.appendChild(j);
        }

        if (import.meta.env.DEV) {
          console.log(`[Analytics Debug] Google tag configured with Ads: ${adsId} and GA4: ${ga4Ids.join(", ")} (using script ID: ${mainTagId})`);
        }
      } else {
        // If window.gtag already exists, safely configure both
        if (adsId) {
          window.gtag("config", adsId);
        }
        ga4Ids.forEach((id) => window.gtag("config", id, { send_page_view: false }));

        if (import.meta.env.DEV) {
          console.log(`[Analytics Debug] Google tag already initialized. Re-configured Ads: ${adsId} and GA4: ${ga4Ids.join(", ")}`);
        }
      }
    }

    // 4. Scroll depth listener
    const handleScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollHeight > 0) {
        const depth = Math.round((scrollTop / scrollHeight) * 100);
        if (depth > maxScrollDepthRef.current) {
          maxScrollDepthRef.current = Math.min(depth, 100);
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    // 4b. Global click listener for key CTA tracking (WhatsApp, Call, Become Tutor)
    const handleGlobalClick = (e) => {
      const target = e.target.closest("a");
      if (!target) return;
      
      const href = target.getAttribute("href") || "";
      
      if (href.includes("wa.me") || href.includes("whatsapp.com")) {
        trackEvent("whatsapp_click", href);
      }
      
      if (href.startsWith("tel:")) {
        trackEvent("call_click", href);
      }

      if (href.includes("tutor-verification") || href.includes("tutor-register") || href.includes("become-tutor")) {
        trackEvent("become_tutor", href);
      }
    };

    window.addEventListener("click", handleGlobalClick);

    // 5. Visibility and beforeunload listener to update time spent on final page
    const handleUnloadOrVisibility = () => {
      const timeSpent = secondsShown();
      if (timeSpent > 0 || maxScrollDepthRef.current > 0) {
        updatePageView(currentPathRef.current, timeSpent, maxScrollDepthRef.current);
      }
    };

    window.addEventListener("beforeunload", handleUnloadOrVisibility);
    
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        handleUnloadOrVisibility();
        if (startTimeRef.current) shownForRef.current += Date.now() - startTimeRef.current;
        startTimeRef.current = 0;
      } else if (!startTimeRef.current) {
        startTimeRef.current = Date.now();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("click", handleGlobalClick);
      window.removeEventListener("beforeunload", handleUnloadOrVisibility);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // Track location/pathname changes
  useEffect(() => {
    // Report stats for the previous page. The first page has none before it: reporting there
    // saved an extra, empty page view.
    if (!firstPageRef.current) updatePageView(currentPathRef.current, secondsShown(), maxScrollDepthRef.current);
    firstPageRef.current = false;

    // Reset stats for the new page
    currentPathRef.current = location.pathname;
    startTimeRef.current = document.visibilityState === "hidden" ? 0 : Date.now();
    shownForRef.current = 0;
    maxScrollDepthRef.current = 0;

    // Log new page view
    trackPageChange(location.pathname);
    metaPageView(location.pathname);
    startPageInteraction(location.pathname);

    // Funnel entries
    if (location.pathname === "/") {
      trackEvent("homepage_visit");
      trackEvent("plans_viewed");
    } else if (location.pathname === "/parent-enquiry") {
      trackEvent("enquiry_started");
    } else if (location.pathname === "/thank-you") {
      trackEvent("thank_you_viewed");
    }
  }, [location.pathname]);

  return null;
}
