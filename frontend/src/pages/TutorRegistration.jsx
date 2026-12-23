import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import imageCompression from "browser-image-compression";
import {
  User,
  Mail,
  Phone,
  Briefcase,
  MapPin,
  Car,
  UploadCloud,
  FileCheck2,
  Camera,
  Clock3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  GraduationCap,
  Sparkles,
  X,
  Loader2,
} from "lucide-react";

import { API_BASE } from "../config";
import Seo from "../components/seo/Seo";
import { FORM_PAGES } from "../seo/forms";
import { LocationField } from "../components/LocationPicker";
import FeedbackWidget from "../components/FeedbackWidget";
import TutorExistsDialog from "../components/TutorExistsDialog";
import TutorBadge from "../components/tutors/TutorBadge";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import WhatsAppIcon from "../components/WhatsAppIcon";
import "@fontsource-variable/fraunces/standard.css";
import "@fontsource-variable/fraunces/standard-italic.css";
import {
  experienceOptions,
  occupationOptions,
  genderOptions,
  cityOptions,
  travelDistanceOptions,
  gradeOptions,
  boardOptions,
  subjectOptions,
  timingGroups,
} from "../data/tutorFormOptions";

const DRAFT_KEY = "tutorRegistrationDraft";

// Same look as the partial tutor form: Plus Jakarta Sans for text, Fraunces for headings
const BODY_FONT = { fontFamily: "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif" };
const DISPLAY_FONT = { fontFamily: "'Fraunces Variable', Georgia, serif" };
const COMMUNITY_URL = "https://saraswatitutorial.com/join-community";

// Shared classes for the choice buttons (classes, boards, subjects, timings, yes/no)
const chipClass = (active) =>
  `rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-100 dark:focus-visible:ring-blue-500/30 ${
    active
      ? "border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/20"
      : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/50 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:border-blue-400/50 dark:hover:bg-blue-500/10"
  }`;

// A box that groups related questions inside a step
const PANEL = "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-white/10 dark:bg-white/[0.02]";
const PANEL_SOFT = "rounded-2xl border border-slate-200 bg-slate-50/70 p-5 sm:p-6 dark:border-white/10 dark:bg-slate-950/40";
const PANEL_TITLE = "text-lg font-bold text-slate-900 dark:text-white";

const initialFormData = {
  name: "",
  email: "",
  experience: "",
  hasOccupation: "",
  occupation: "",
  organization: "",
  phone: "",
  locations: [],
  hasVehicle: "",
  vehicleNumber: "",
  idProof: null,
  expCert: null,
  otherDoc: null,
  photo: null,
  timings: [],
  agreement: false,
  gender: "",
  whatsapp: "",
  city: "",
  fullAddress: "",
  area: "",
  pincode: "",
  placeLabel: "",
  houseDetails: "",
  latitude: null,
  longitude: null,
  grades: [],
  boards: [],
  subjects: [],
  maxTravelDistance: "",
  qualification: "",
  attendanceAgreement: false,
};

const steps = [
  {
    number: 1,
    title: "About you",
    subtitle: "Contact details",
    icon: User,
  },
  {
    number: 2,
    title: "What you teach",
    subtitle: "Subjects & classes",
    icon: MapPin,
  },
  {
    number: 3,
    title: "Area & documents",
    subtitle: "Timings & verification",
    icon: ShieldCheck,
  },
];

export default function TutorRegistration() {
  const navigate = useNavigate();

  const host = window.location.hostname;
  const defaultIsMumbai =
    host.startsWith("mumbai.") ||
    localStorage.getItem("userLocation") === "Mumbai";

  const [step, setStep] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      return saved?.step || 1;
    } catch { return 1; }
  });
  const [formData, setFormData] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (saved?.formData) {
        // File objects cannot be stored in localStorage — restored as null
        const { photo, idProof, expCert, otherDoc, ...rest } = saved.formData;
        return {
          ...initialFormData,
          ...rest,
          city: rest.city || (defaultIsMumbai ? "Mumbai" : "Bangalore"),
          photo: null,
          idProof: null,
          expCert: null,
          otherDoc: null,
        };
      }
    } catch {}
    return { ...initialFormData, city: defaultIsMumbai ? "Mumbai" : "Bangalore" };
  });

  // Persistent Cloudinary URLs for each document — these survive refresh/restore
  const [uploadedUrls, setUploadedUrls] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      const fd = saved?.formData || {};
      return {
        photo:    fd.photoUrl    || "",
        idProof:  fd.idProofUrl  || "",
        expCert:  fd.expCertUrl  || "",
        otherDoc: fd.otherDocUrl || "",
      };
    } catch {}
    return { photo: "", idProof: "", expCert: "", otherDoc: "" };
  });

  // Per-field upload in-progress flag
  const [uploadingFile, setUploadingFile] = useState({
    photo: false,
    idProof: false,
    expCert: false,
    otherDoc: false,
  });
  const isAnyUploading = Object.values(uploadingFile).some(Boolean);
  const [showDraftBanner, setShowDraftBanner] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      return !!(saved?.formData && saved.step > 1);
    } catch { return false; }
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  // Set when the number is already registered: "log in instead" popup
  const [existsInfo, setExistsInfo] = useState(null);
  const [checkingExists, setCheckingExists] = useState(false);
  const [touched, setTouched] = useState({});
  const [previewPhoto, setPreviewPhoto] = useState(null);
  const [showInstructionsModal, setShowInstructionsModal] = useState(false);
  // Cloud draft sync state
  const [draftSyncStatus, setDraftSyncStatus] = useState(null); // null | 'saving' | 'saved' | 'error'
  // Set while submitting and after: stops auto-saves re-creating the draft the server just deleted
  const submittingRef = useRef(false);
  const canSaveDraft = () => !submittingRef.current && /^\d{10}$/.test(formData.phone || "");

  // Always starts unticked; the tutor ticks it themselves if WhatsApp = phone
  const [sameAsMobile, setSameAsMobile] = useState(false);

  // Save form progress to localStorage whenever state changes
  useEffect(() => {
    try {
      const draft = {
        step,
        sameAsMobile,
        formData: {
          ...formData,
          // Strip File objects (cannot serialize)
          photo: null,
          idProof: null,
          expCert: null,
          otherDoc: null,
          // Persist Cloudinary URL strings instead
          photoUrl:    uploadedUrls.photo    || "",
          idProofUrl:  uploadedUrls.idProof  || "",
          expCertUrl:  uploadedUrls.expCert  || "",
          otherDocUrl: uploadedUrls.otherDoc || "",
        },
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {}
  }, [step, formData, sameAsMobile, uploadedUrls]);

  // Also save to backend when the tab is hidden / minimised
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        try {
          const draft = {
            step,
            sameAsMobile,
            formData: {
              ...formData,
              photo: null, idProof: null, expCert: null, otherDoc: null,
              photoUrl:    uploadedUrls.photo    || "",
              idProofUrl:  uploadedUrls.idProof  || "",
              expCertUrl:  uploadedUrls.expCert  || "",
              otherDocUrl: uploadedUrls.otherDoc || "",
            },
          };
          localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
        } catch {}
        // Also push to backend; keepalive lets the request finish even if the page is closing
        if (canSaveDraft()) {
          saveDraftToServer(step, formData, sameAsMobile, uploadedUrls, { keepalive: true });
        }
      }
    };
    // pagehide covers closing the tab on iPhone, where visibilitychange is not always sent
    const handlePageHide = () => {
      if (canSaveDraft()) saveDraftToServer(step, formData, sameAsMobile, uploadedUrls, { keepalive: true });
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [step, formData, sameAsMobile, uploadedUrls]);

  // Auto-save to the backend a moment after the tutor stops typing, once the phone is valid,
  // so someone who leaves part-way through a step (before Continue) still appears in Tutor Drafts
  useEffect(() => {
    if (!canSaveDraft()) return;
    const timer = setTimeout(() => saveDraftToServer(step, formData, sameAsMobile, uploadedUrls), 2000);
    return () => clearTimeout(timer);
  }, [step, formData, sameAsMobile, uploadedUrls]);


  // Sync WhatsApp with phone when sameAsMobile is checked
  useEffect(() => {
    if (sameAsMobile) {
      setFormData((prev) => ({
        ...prev,
        whatsapp: prev.phone,
      }));
      setErrors((prev) => ({
        ...prev,
        whatsapp: "",
      }));
    }
  }, [formData.phone, sameAsMobile]);

  useEffect(() => {
    if (!formData.photo) {
      setPreviewPhoto(null);
      return;
    }

    const url = URL.createObjectURL(formData.photo);
    setPreviewPhoto(url);

    return () => URL.revokeObjectURL(url);
  }, [formData.photo]);

  const progress = (step / 3) * 100;

  const handleMulti = (field, value) => {
    setFormData((prev) => {
      const arr = prev[field];

      return {
        ...prev,
        [field]: arr.includes(value)
          ? arr.filter((v) => v !== value)
          : [...arr, value],
      };
    });

    setErrors((prev) => ({
      ...prev,
      [field]: "",
    }));
  };

  const validateField = (name, value) => {
    if (name === "name") {
      if (!value || value.trim().length < 3) return "Name must be at least 3 characters";
    }

    if (name === "email") {
      if (!value || !value.trim()) return "Email address is required";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()))
        return "Enter a valid email address";
    }

    if (name === "phone") {
      if (!value) return "Phone number is required";
      const phoneRegex = /^\d{10}$/;
      if (!phoneRegex.test(value)) return "Enter a valid 10-digit phone number";
    }

    if (name === "experience") {
      if (!value) return "Select experience";
    }

    if (name === "gender") {
      if (!value) return "Select gender";
    }

    if (name === "whatsapp") {
      if (!value) return "WhatsApp number is required";
      const phoneRegex = /^\d{10}$/;
      if (!phoneRegex.test(value)) return "Enter a valid 10-digit WhatsApp number";
    }

    if (name === "qualification") {
      if (!value || value.trim().length < 2) return "Enter your qualification";
    }

    if (name === "maxTravelDistance") {
      if (!value) return "Select maximum travel distance";
    }

    if (name === "city") {
      if (!value) return "Select city";
    }

    if (name === "fullAddress") {
      if (!value || value.trim().length < 10) return "Enter full address (min 10 characters)";
    }

    return "";
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "city") {
      setFormData((prev) => ({
        ...prev,
        city: value,
        locations: [],
        latitude: null,
        longitude: null,
        area: "",
        pincode: "",
        placeLabel: "",
        houseDetails: "",
        fullAddress: "",
      }));
      setOpenGroup(value === "Mumbai" ? "Western Suburbs" : "East Bangalore");
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }

    const error = validateField(name, value);

    setErrors((prev) => ({
      ...prev,
      [name]: error,
    }));
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;

    setTouched((prev) => ({
      ...prev,
      [name]: true,
    }));

    const error = validateField(name, value);

    setErrors((prev) => ({
      ...prev,
      [name]: error,
    }));
  };

  const validateStep1 = () => {
    const nextErrors = {
      name: validateField("name", formData.name),
      email: validateField("email", formData.email),
      phone: validateField("phone", formData.phone),
      gender: validateField("gender", formData.gender),
      whatsapp: sameAsMobile ? "" : validateField("whatsapp", formData.whatsapp),
    };

    const cleaned = Object.fromEntries(
      Object.entries(nextErrors).filter(([, value]) => value)
    );

    setErrors((prev) => ({
      ...prev,
      ...cleaned,
    }));

    setTouched((prev) => ({
      ...prev,
      name: true,
      email: true,
      phone: true,
      gender: true,
      whatsapp: true,
    }));

    if (Object.keys(cleaned).length > 0) {
      return Object.values(cleaned)[0];
    }

    return null;
  };

  const validateStep2 = () => {
    const nextErrors = {
      experience: validateField("experience", formData.experience),
      qualification: validateField("qualification", formData.qualification),
    };

    if (!formData.grades.length) nextErrors.grades = "Select at least one grade";
    if (!formData.boards.length) nextErrors.boards = "Select at least one board";
    if (!formData.subjects.length) nextErrors.subjects = "Select at least one subject";

    if (!formData.hasOccupation) {
      nextErrors.hasOccupation = "Please select if you have school/college experience";
    } else if (formData.hasOccupation === "yes" && !formData.occupation) {
      nextErrors.occupation = "Please select your occupation";
    }

    const cleaned = Object.fromEntries(
      Object.entries(nextErrors).filter(([, value]) => value)
    );

    setErrors((prev) => ({
      ...prev,
      ...cleaned,
    }));

    if (Object.keys(cleaned).length > 0) {
      return Object.values(cleaned)[0];
    }

    return null;
  };

  const validateStep3 = () => {
    const nextErrors = {
      city: validateField("city", formData.city),
      maxTravelDistance: validateField("maxTravelDistance", formData.maxTravelDistance),
    };

    if (formData.hasVehicle === "yes" && !formData.vehicleNumber.trim()) {
      nextErrors.vehicleNumber = "Enter vehicle number";
    }

    if (formData.latitude == null || formData.longitude == null) {
      nextErrors.location = "Add your location on the map";
    } else if (!formData.houseDetails || formData.houseDetails.trim().length < 3) {
      nextErrors.location = "Enter house, flat, or building details";
    }

    if (!formData.photo) return "Profile photo is required";
    if (!formData.idProof) return "ID Proof is required";
    if (!formData.expCert) return "Education Certificate is required";
    if (!formData.timings.length) return "Select at least one available timing";
    if (!formData.agreement) return "You must agree to the placement fee terms";
    if (!formData.attendanceAgreement) return "You must agree to the attendance marking guidelines";

    const cleaned = Object.fromEntries(
      Object.entries(nextErrors).filter(([, value]) => value)
    );

    setErrors((prev) => ({
      ...prev,
      ...cleaned,
    }));

    if (Object.keys(cleaned).length > 0) {
      return Object.values(cleaned)[0];
    }

    return null;
  };

  const validateForm = () => {
    const step1Error = validateStep1();
    if (step1Error) return step1Error;

    const step2Error = validateStep2();
    if (step2Error) return step2Error;

    const step3Error = validateStep3();
    if (step3Error) return step3Error;

    return null;
  };

  const uploadSingleFile = async (fieldName, file) => {
    if (!file) return {};

    const fd = new FormData();
    fd.append(fieldName, file);

    const res = await axios.post(`${API_BASE}/upload`, fd, {
      timeout: 120000,
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return res.data;
  };

  const compressImage = async (file) => {
    if (!file) return null;

    const options = {
      maxSizeMB: 0.8,
      maxWidthOrHeight: 1200,
      useWebWorker: true,
      initialQuality: 0.7,
    };

    try {
      return await imageCompression(file, options);
    } catch {
      return file;
    }
  };

  const convertToFile = (compressedFile, fallbackName) => {
    if (!compressedFile) return null;

    return new File([compressedFile], fallbackName, {
      type: compressedFile.type || "image/jpeg",
    });
  };

  // ─── Backend draft sync ──────────────────────────────────────────────────────
  // Mirrors the ParentEnquiry saveDraft pattern.
  // Called on every validated step advance and on tab-hide.
  const saveDraftToServer = async (stepReached, currentFormData, currentSameAsMobile, currentUploadedUrls, { keepalive = false } = {}) => {
    const phone = currentFormData.phone;
    if (!phone || submittingRef.current) return; // phone is the key; never re-create a draft once submitted

    const urls = currentUploadedUrls || uploadedUrls;
    setDraftSyncStatus("saving");
    try {
      await fetch(`${API_BASE}/tutors/draft`, {
        method: "POST",
        keepalive,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          stepReached,
          sameAsMobile: currentSameAsMobile,
          formData: {
            ...currentFormData,
            // Strip File objects — cannot be serialised
            photo: null,
            idProof: null,
            expCert: null,
            otherDoc: null,
            // Persist Cloudinary URL strings so documents survive refresh
            photoUrl:    urls.photo    || "",
            idProofUrl:  urls.idProof  || "",
            expCertUrl:  urls.expCert  || "",
            otherDocUrl: urls.otherDoc || "",
          },
          visitor_id: localStorage.getItem("visitor_id") || "",
          session_id: sessionStorage.getItem("session_id") || "",
        }),
      });
      setDraftSyncStatus("saved");
      setTimeout(() => setDraftSyncStatus(null), 3000);
    } catch (err) {
      console.warn("[TutorDraft] Backend sync failed:", err.message);
      setDraftSyncStatus("error");
      setTimeout(() => setDraftSyncStatus(null), 4000);
    }
  };

  // ─── Upload-on-select handler ─────────────────────────────────────────────────
  // Called immediately when the tutor picks a file — uploads to Cloudinary and
  // stores the returned URL. The URL is then included in every draft save.
  const handleFileSelect = async (fieldName, file) => {
    if (!file) {
      setFormData((prev) => ({ ...prev, [fieldName]: null }));
      return;
    }

    // Store File object for local preview
    setFormData((prev) => ({ ...prev, [fieldName]: file }));

    // Begin background upload
    setUploadingFile((prev) => ({ ...prev, [fieldName]: true }));
    try {
      const processed = await processUploadFile(file, fieldName);
      const result = await uploadSingleFile(fieldName, processed);
      const url = result[fieldName] || "";
      setUploadedUrls((prev) => ({ ...prev, [fieldName]: url }));
    } catch (err) {
      console.error(`[TutorDraft] Upload failed for ${fieldName}:`, err.message);
      // Don't block the user — they can still submit (will re-upload on submit)
    } finally {
      setUploadingFile((prev) => ({ ...prev, [fieldName]: false }));
    }
  };

  const processUploadFile = async (file, fallbackPrefix) => {
    if (!file) return null;
    const extension = file.name.split(".").pop();
    if (file.type === "application/pdf" || extension.toLowerCase() === "pdf") {
      return new File([file], `${fallbackPrefix}.pdf`, { type: "application/pdf" });
    }
    const compressed = await compressImage(file);
    return convertToFile(compressed, `${fallbackPrefix}.jpg`);
  };

  const handleSubmit = async () => {
    if (loading) return;
    if (isAnyUploading) {
      alert("Please wait — a document is still uploading.");
      return;
    }

    const error = validateForm();

    if (error) {
      alert(error);
      return;
    }

    submittingRef.current = true;
    let registered = false;
    try {
      setLoading(true);

      const MAX_SIZE = 8 * 1024 * 1024;

      const filesToCheck = [
        formData.photo,
        formData.idProof,
        formData.expCert,
        formData.otherDoc,
      ];

      for (const file of filesToCheck) {
        if (file && file.size > MAX_SIZE) {
          alert("Each file should be under 8MB");
          setLoading(false);
          return;
        }
      }

      // For each document: reuse existing Cloudinary URL if already uploaded,
      // otherwise upload now. This prevents double-uploading.
      let finalPhotoUrl = uploadedUrls.photo;
      if (!finalPhotoUrl) {
        const photoFile = await processUploadFile(formData.photo, "photo");
        const photoRes  = await uploadSingleFile("photo", photoFile);
        finalPhotoUrl   = photoRes.photo || "";
      }

      let finalIdProofUrl = uploadedUrls.idProof;
      if (!finalIdProofUrl) {
        const idFile      = await processUploadFile(formData.idProof, "idproof");
        const idRes       = await uploadSingleFile("idProof", idFile);
        finalIdProofUrl   = idRes.idProof || "";
      }

      let finalExpCertUrl = uploadedUrls.expCert;
      if (!finalExpCertUrl) {
        const certFile    = await processUploadFile(formData.expCert, "certificate");
        const certRes     = await uploadSingleFile("expCert", certFile);
        finalExpCertUrl   = certRes.expCert || "";
      }

      let finalOtherDocUrl = uploadedUrls.otherDoc;
      if (!finalOtherDocUrl && formData.otherDoc) {
        const otherFile   = await processUploadFile(formData.otherDoc, "otherdoc");
        const otherRes    = await uploadSingleFile("otherDoc", otherFile);
        finalOtherDocUrl  = otherRes.otherDoc || "";
      }

      await axios.post(`${API_BASE}/tutors`, {
        ...formData,
        locations: formData.area
          ? [`${formData.area}${formData.city ? `, ${formData.city}` : ""}`]
          : [],
        latitude: formData.latitude,
        longitude: formData.longitude,
        area: formData.area || "",
        pincode: formData.pincode || "",
        photo: finalPhotoUrl,
        documents: {
          idProof:  finalIdProofUrl,
          expCert:  finalExpCertUrl,
          otherDoc: finalOtherDocUrl,
        },
        status: "pending",
      });

      registered = true;
      localStorage.removeItem(DRAFT_KEY);
      navigate("/thank-you?type=tutor");
    } catch (err) {
      if (err?.response?.status === 409 && err.response.data?.code === "TUTOR_EXISTS") {
        setExistsInfo(err.response.data);
        return;
      }
      console.error("FULL ERROR:", err);

      alert(
        err?.response?.data?.message ||
          err.message ||
          "Upload failed. Try again."
      );
    } finally {
      setLoading(false);
      // Submission failed: keep saving the draft while they fix it
      if (!registered) submittingRef.current = false;
    }
  };

  // Already registered with this number? Asked before step 2 so nobody
  // fills the whole form first. If the check can't be made, carry on: the
  // server checks again when the form is sent.
  const alreadyRegistered = async () => {
    setCheckingExists(true);
    try {
      const { data } = await axios.post(`${API_BASE}/tutors/check-exists`, {
        phone: formData.phone,
        whatsapp: sameAsMobile ? formData.phone : formData.whatsapp,
      });
      if (data?.exists) {
        setExistsInfo(data);
        return true;
      }
    } catch {
      // network trouble: the final submit still checks
    } finally {
      setCheckingExists(false);
    }
    return false;
  };

  const goNext = async () => {
    if (checkingExists) return;
    if (step === 1) {
      const error = validateStep1();
      if (error) {
        alert(error);
        return;
      }
      if (await alreadyRegistered()) return;
    }

    if (step === 2) {
      const error = validateStep2();
      if (error) {
        alert(error);
        return;
      }
    }

    if (step === 3) {
      const error = validateStep3();
      if (error) {
        alert(error);
        return;
      }
    }

    const nextStepVal = Math.min(step + 1, 3);
    // Sync to backend on every validated step advance (include latest URLs)
    saveDraftToServer(nextStepVal, formData, sameAsMobile, uploadedUrls);
    setStep(nextStepVal);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goBack = () => {
    setStep((prev) => Math.max(prev - 1, 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const isStep1Ready =
    formData.name &&
    formData.email &&
    formData.phone &&
    formData.gender &&
    (sameAsMobile || formData.whatsapp) &&
    !errors.name &&
    !errors.email &&
    !errors.phone &&
    !errors.gender &&
    (sameAsMobile || !errors.whatsapp);

  const isStep2Ready =
    formData.experience &&
    formData.qualification &&
    formData.grades.length > 0 &&
    formData.boards.length > 0 &&
    formData.subjects.length > 0 &&
    formData.hasOccupation &&
    (formData.hasOccupation === "no" || formData.occupation) &&
    !errors.experience &&
    !errors.qualification;

  const isStep3Ready =
    formData.city &&
    formData.fullAddress &&
    formData.latitude != null &&
    formData.longitude != null &&
    (formData.houseDetails || "").trim().length >= 3 &&
    formData.maxTravelDistance &&
    formData.hasVehicle &&
    (formData.hasVehicle === "no" || formData.vehicleNumber.trim()) &&
    // Accept either a File object (just selected) or an already-uploaded URL
    (formData.photo    || uploadedUrls.photo) &&
    (formData.idProof  || uploadedUrls.idProof) &&
    (formData.expCert  || uploadedUrls.expCert) &&
    formData.timings.length > 0 &&
    formData.agreement &&
    formData.attendanceAgreement &&
    !errors.city &&
    !errors.fullAddress &&
    !errors.maxTravelDistance &&
    (formData.hasVehicle === "no" || !errors.vehicleNumber) &&
    !isAnyUploading;

  return (
    <>
      <Seo title={FORM_PAGES["/tutor-verification"].title} description={FORM_PAGES["/tutor-verification"].description} path="/tutor-verification" />
      {loading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-[2rem] bg-white dark:bg-slate-900 p-8 text-center shadow-2xl dark:shadow-slate-950/50 border border-transparent dark:border-slate-700">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/40">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
            </div>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              Submitting your profile
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
              Uploading documents securely. Please do not close this page.
            </p>
          </div>
        </div>
      )}

      <div style={BODY_FONT} className="relative flex min-h-screen flex-col bg-[#f5f7fb] text-slate-800 antialiased dark:bg-[#0b1120] dark:text-slate-100">
      {/* Soft brand colour behind the top of the page */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(60%_60%_at_15%_0%,rgba(37,99,235,0.12),transparent),radial-gradient(50%_50%_at_90%_10%,rgba(16,185,129,0.10),transparent)] dark:opacity-70" />

      <div className="relative">
        <SiteHeader city={defaultIsMumbai ? "Mumbai" : "Bangalore"} sticky={false} audience="tutor" />
      </div>

      <main data-own-colors className="relative mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-6 sm:px-6 md:pt-10">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-blue-700 shadow-sm ring-1 ring-blue-100 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/30">
            <ShieldCheck className="h-3.5 w-3.5" />
            Tutor registration
          </span>
          <h1 style={DISPLAY_FONT} className="mt-5 text-[2.5rem] font-semibold leading-[1.08] tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            Become a <span className="italic text-blue-600 dark:text-blue-400">verified tutor</span>
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-slate-600 dark:text-slate-400 sm:text-base">
            Build your teaching profile, choose where you teach, upload your documents, and our team reviews your profile.
          </p>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[330px_minmax(0,1fr)] lg:gap-10">
          {/* The tutor's badge, filling in as they type */}
          <aside className="hidden lg:sticky lg:top-6 lg:block lg:self-start" aria-label="Your tutor badge">
            <TutorBadge form={formData} photo={previewPhoto || uploadedUrls.photo} docs={{ idProof: !!(formData.idProof || uploadedUrls.idProof), expCert: !!(formData.expCert || uploadedUrls.expCert) }} />
          </aside>

          <div className="min-w-0 space-y-6">
          <div className="lg:hidden">
            <TutorBadge form={formData} photo={previewPhoto || uploadedUrls.photo} docs={{ idProof: !!(formData.idProof || uploadedUrls.idProof), expCert: !!(formData.expCert || uploadedUrls.expCert) }} variant="fold" />
          </div>

          <div className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-slate-200/60 ring-1 ring-slate-200/70 dark:bg-slate-900/60 dark:shadow-2xl dark:shadow-black/40 dark:ring-white/10">
            {/* Step tracker */}
            <div className="border-b border-slate-100 px-5 py-5 dark:border-white/10 sm:px-8">
              <ol className="flex items-center gap-2 sm:gap-3">
                {steps.map((item, i) => {
                  const active = step === item.number;
                  const done = step > item.number;
                  return (
                    <li key={item.number} className={`flex min-w-0 items-center gap-2 sm:gap-3 ${i < steps.length - 1 ? "flex-1" : ""}`}>
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold transition ${
                          done
                            ? "bg-emerald-600 text-white"
                            : active
                            ? "bg-blue-600 text-white ring-4 ring-blue-100 dark:ring-blue-500/25"
                            : "bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400"
                        }`}
                        aria-current={active ? "step" : undefined}
                      >
                        {done ? <CheckCircle2 className="h-5 w-5" /> : item.number}
                      </span>
                      <span className="hidden min-w-0 sm:block">
                        <span className={`block truncate text-sm font-bold ${active ? "text-slate-900 dark:text-white" : "text-slate-600 dark:text-slate-300"}`}>{item.title}</span>
                        <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{item.subtitle}</span>
                      </span>
                      {i < steps.length - 1 && (
                        <span className={`h-0.5 min-w-4 flex-1 rounded-full ${done ? "bg-emerald-500" : "bg-slate-200 dark:bg-white/10"}`} aria-hidden="true" />
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>

            {showDraftBanner && (
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-blue-100 bg-blue-50/70 px-5 py-3 text-sm dark:border-blue-500/20 dark:bg-blue-500/10 sm:px-8">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Your earlier answers are still here. Continue where you left off.</span>
                <span className="flex items-center gap-3">
                  {draftSyncStatus === "saving" && (
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving…
                    </span>
                  )}
                  {draftSyncStatus === "saved" && (
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Saved
                    </span>
                  )}
                  {draftSyncStatus === "error" && (
                    <span className="text-xs font-semibold text-amber-700">Offline, saved on this device</span>
                  )}
                  <button type="button" onClick={() => setShowDraftBanner(false)} className="text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer" aria-label="Close">
                    <X className="h-4 w-4" />
                  </button>
                </span>
              </div>
            )}

            <div className="px-5 py-6 sm:px-8 sm:py-8">
            {step === 1 && (
              <section className="animate-fadeIn">
                <StepHeader
                  eyebrow="Step 1 of 3"
                  title="About you"
                  description="Enter your personal and contact details."
                />

                <div className="grid gap-5 md:grid-cols-2">
                  <InputField
                    icon={User}
                    label="Name"
                    required
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Name as per ID"
                    error={touched.name ? errors.name : ""}
                  />

                  <InputField
                    icon={Mail}
                    label="Email Address"
                    required
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="your@email.com"
                    error={touched.email ? errors.email : ""}
                  />

                  <InputField
                    icon={Phone}
                    label="Phone Number"
                    required
                    name="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="10-digit mobile number"
                    error={touched.phone ? errors.phone : ""}
                  />

                  <div>
                    <InputField
                      icon={Phone}
                      label="WhatsApp Number"
                      required={!sameAsMobile}
                      name="whatsapp"
                      type="tel"
                      value={sameAsMobile ? formData.phone : formData.whatsapp}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      disabled={sameAsMobile}
                      placeholder="10-digit WhatsApp number"
                      error={touched.whatsapp ? errors.whatsapp : ""}
                      className={sameAsMobile ? "opacity-60" : ""}
                    />
                    <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={sameAsMobile}
                        onChange={(e) => setSameAsMobile(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 accent-blue-600"
                      />
                      Same as phone number
                    </label>
                  </div>

                  <SelectField
                    icon={User}
                    label="Gender"
                    required
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    error={touched.gender ? errors.gender : ""}
                    options={genderOptions}
                    placeholder="Select Gender"
                  />
                </div>

                <NavigationFooter>
                  <div />
                  <PrimaryButton disabled={!isStep1Ready || checkingExists} onClick={goNext}>
                    {checkingExists ? "Checking..." : "Next"} <ChevronRight className="h-4 w-4" />
                  </PrimaryButton>
                </NavigationFooter>
              </section>
            )}

            {step === 2 && (
              <section className="animate-fadeIn">
                <StepHeader
                  eyebrow="Step 2 of 3"
                  title="What you teach"
                  description="Tell us about your qualifications, experience, and what you teach."
                />

                <div className="space-y-6">
                  <div className="grid gap-5 md:grid-cols-2">
                    <SelectField
                      icon={GraduationCap}
                      label="Experience"
                      required
                      name="experience"
                      value={formData.experience}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      error={touched.experience ? errors.experience : ""}
                      options={experienceOptions}
                      placeholder="Select Experience"
                    />

                    <InputField
                      icon={GraduationCap}
                      label="Qualification"
                      required
                      name="qualification"
                      value={formData.qualification}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="e.g. B.Ed, M.Sc in Physics, B.Tech"
                      error={touched.qualification ? errors.qualification : ""}
                    />
                  </div>

                  <div className={`${PANEL} space-y-5`}>
                    <div className="space-y-2">
                      <label className="block text-sm font-bold text-slate-800 dark:text-slate-100">
                        Grades Can Teach <span className="text-red-500">*</span>
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {gradeOptions.map((opt) => {
                          const active = formData.grades.includes(opt);
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => handleMulti("grades", opt)}
                              className={chipClass(active)}
                            >
                              {active ? "\u2713 " : ""}
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {errors.grades && <p className="text-xs font-bold text-red-600">{errors.grades}</p>}
                    </div>

                    <div className="space-y-2">
                      <label className="block text-sm font-bold text-slate-800 dark:text-slate-100">
                        Boards Can Teach <span className="text-red-500">*</span>
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {boardOptions.map((opt) => {
                          const active = formData.boards.includes(opt);
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => handleMulti("boards", opt)}
                              className={chipClass(active)}
                            >
                              {active ? "\u2713 " : ""}
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {errors.boards && <p className="text-xs font-bold text-red-600">{errors.boards}</p>}
                    </div>

                    <div className="space-y-2">
                      <label className="block text-sm font-bold text-slate-800 dark:text-slate-100">
                        Subjects <span className="text-red-500">*</span>
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {subjectOptions.map((opt) => {
                          const active = formData.subjects.includes(opt);
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => handleMulti("subjects", opt)}
                              className={chipClass(active)}
                            >
                              {active ? "\u2713 " : ""}
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {errors.subjects && <p className="text-xs font-bold text-red-600">{errors.subjects}</p>}
                    </div>
                  </div>

                  <div className={PANEL_SOFT}>
                    <p className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">
                      Have you worked or are you working in any school, college,
                      or institute?
                    </p>

                    <SegmentedButtons
                      value={formData.hasOccupation}
                      options={[
                        { label: "Yes", value: "yes" },
                        { label: "No", value: "no" },
                      ]}
                      onChange={(value) => {
                        setFormData((prev) => ({
                          ...prev,
                          hasOccupation: value,
                          occupation: value === "no" ? "" : prev.occupation,
                          organization: value === "no" ? "" : prev.organization,
                        }));
                        setErrors((prev) => ({
                          ...prev,
                          hasOccupation: "",
                          occupation: "",
                        }));
                      }}
                    />

                    {errors.hasOccupation && (
                      <p className="mt-2 text-sm font-bold text-red-600">
                        {errors.hasOccupation}
                      </p>
                    )}

                    {formData.hasOccupation === "yes" && (
                      <div className="mt-5 grid gap-4 md:grid-cols-2">
                        <SelectField
                          icon={Briefcase}
                          label="Occupation"
                          required
                          name="occupation"
                          value={formData.occupation}
                          onChange={handleChange}
                          error={errors.occupation}
                          options={occupationOptions}
                          placeholder="Select occupation"
                        />

                        <InputField
                          icon={Briefcase}
                          label="Organization / Company Name"
                          name="organization"
                          value={formData.organization || ""}
                          onChange={handleChange}
                          placeholder="School, college, institute, or company"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <NavigationFooter>
                  <SecondaryButton onClick={goBack}>
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </SecondaryButton>
                  <PrimaryButton disabled={!isStep2Ready} onClick={goNext}>
                    Next <ChevronRight className="h-4 w-4" />
                  </PrimaryButton>
                </NavigationFooter>
              </section>
            )}

            {step === 3 && (
              <section className="animate-fadeIn">
                <StepHeader
                  eyebrow="Step 3 of 3"
                  title="Where, when and documents"
                  description="Provide your address, travel preference, select timings, and upload documents."
                />

                <div className="space-y-6">
                  {/* Address Section */}
                  <div className={`${PANEL} space-y-5`}>
                    <h3 className={PANEL_TITLE}>Address</h3>
                    <div className="grid gap-5 md:grid-cols-2">
                      <SelectField
                        icon={MapPin}
                        label="City"
                        required
                        name="city"
                        value={formData.city}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.city ? errors.city : ""}
                        options={
                          cityOptions.includes(formData.city) || !formData.city
                            ? cityOptions
                            : [formData.city, ...cityOptions]
                        }
                        placeholder="Select City"
                      />

                      <SelectField
                        icon={MapPin}
                        label="Maximum Travel Distance"
                        required
                        name="maxTravelDistance"
                        value={formData.maxTravelDistance}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.maxTravelDistance ? errors.maxTravelDistance : ""}
                        options={travelDistanceOptions}
                        placeholder="Select Max Travel Distance"
                      />
                    </div>

                    <LocationField
                      label="Your location"
                      required
                      biasCity={formData.city}
                      error={errors.location || (touched.fullAddress ? errors.fullAddress : "")}
                      emptyText="Add the area where you can teach"
                      value={{
                        latitude: formData.latitude,
                        longitude: formData.longitude,
                        area: formData.area,
                        city: formData.city,
                        pincode: formData.pincode,
                        placeLabel: formData.placeLabel,
                        houseDetails: formData.houseDetails,
                      }}
                      onChange={(location) => {
                        setFormData((prev) => ({
                          ...prev,
                          latitude: location.latitude,
                          longitude: location.longitude,
                          area: location.area || "",
                          pincode: location.pincode || "",
                          placeLabel: location.placeLabel || "",
                          houseDetails: location.houseDetails || "",
                          fullAddress: location.fullAddress || "",
                          city: location.city || prev.city,
                          locations: location.area ? [location.area] : [],
                        }));
                        setErrors((prev) => ({
                          ...prev,
                          location: "",
                          fullAddress: "",
                          city: location.city ? "" : prev.city,
                        }));
                      }}
                    />
                  </div>

                  {/* Vehicle Availability */}
                  <div className={PANEL_SOFT}>
                    <div className="mb-3 flex items-center gap-2">
                      <Car className="h-5 w-5 text-slate-700 dark:text-slate-200" />
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                        Do you have a vehicle?
                      </p>
                    </div>

                    <SegmentedButtons
                      value={formData.hasVehicle}
                      options={[
                        { label: "Yes", value: "yes" },
                        { label: "No", value: "no" },
                      ]}
                      onChange={(value) =>
                        setFormData((prev) => ({
                          ...prev,
                          hasVehicle: value,
                          vehicleNumber: value === "no" ? "" : prev.vehicleNumber,
                        }))
                      }
                    />

                    {errors.hasVehicle && (
                      <p className="mt-2 text-sm font-bold text-red-600">
                        {errors.hasVehicle}
                      </p>
                    )}

                    {formData.hasVehicle === "yes" && (
                      <div className="mt-4">
                        <InputField
                          icon={Car}
                          label="Vehicle Number"
                          name="vehicleNumber"
                          value={formData.vehicleNumber}
                          onChange={handleChange}
                          placeholder="Example: KA 01 AB 1234"
                          error={errors.vehicleNumber}
                        />
                      </div>
                    )}
                  </div>

                  {/* Document Upload Section */}
                  <div className={`${PANEL} space-y-5`}>
                    <h3 className={PANEL_TITLE}>Documents</h3>
                    <div className="grid gap-5 md:grid-cols-2">
                      <FileUploadCard
                        icon={Camera}
                        title="Profile Photo"
                        subtitle="Visible to parents"
                        required
                        inputId="photo"
                        file={formData.photo}
                        accept="image/*"
                        preview={previewPhoto}
                        uploadedUrl={uploadedUrls.photo}
                        uploading={uploadingFile.photo}
                        onChange={(file) => handleFileSelect("photo", file)}
                      />

                      <FileUploadCard
                        icon={FileCheck2}
                        title="ID Proof"
                        subtitle="Aadhaar, PAN, Passport, or other valid ID"
                        required
                        inputId="idProof"
                        file={formData.idProof}
                        accept="image/*,.pdf"
                        uploadedUrl={uploadedUrls.idProof}
                        uploading={uploadingFile.idProof}
                        onChange={(file) => handleFileSelect("idProof", file)}
                      />

                      <FileUploadCard
                        icon={GraduationCap}
                        title="Education Certificate"
                        subtitle="Degree, marksheet, or qualification proof"
                        required
                        inputId="expCert"
                        file={formData.expCert}
                        accept="image/*,.pdf"
                        uploadedUrl={uploadedUrls.expCert}
                        uploading={uploadingFile.expCert}
                        onChange={(file) => handleFileSelect("expCert", file)}
                      />

                      <FileUploadCard
                        icon={UploadCloud}
                        title="Experience / Appraisal Document"
                        subtitle="Optional supporting document"
                        inputId="otherDoc"
                        file={formData.otherDoc}
                        accept="image/*,.pdf"
                        uploadedUrl={uploadedUrls.otherDoc}
                        uploading={uploadingFile.otherDoc}
                        onChange={(file) => handleFileSelect("otherDoc", file)}
                      />
                    </div>
                  </div>

                  {/* Available Timings Section */}
                  <div className={PANEL}>
                    <div className="mb-5 flex items-center justify-between">
                      <div>
                        <h3 className={PANEL_TITLE}>When you are free</h3>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                          Choose slots where you are generally available for teaching.
                        </p>
                      </div>
                      <Clock3 className="h-6 w-6 text-slate-500" />
                    </div>

                    <div className="space-y-5">
                      {Object.entries(timingGroups).map(([group, timings]) => (
                        <div key={group}>
                          <p className="mb-2.5 text-sm font-bold text-slate-800 dark:text-slate-100">
                            {group}
                          </p>

                          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                            {timings.map((time) => {
                              const active = formData.timings.includes(time);

                              return (
                                <button
                                  type="button"
                                  key={time}
                                  onClick={() => handleMulti("timings", time)}
                                  className={chipClass(active)}
                                >
                                  {active ? "\u2713 " : ""}
                                  {time}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    {formData.timings.length > 0 && (
                      <p className="mt-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 px-4 py-3 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                        Selected: {formData.timings.join(", ")}
                      </p>
                    )}
                  </div>

                  {/* Fee Agreement */}
                  <div
                    className={`rounded-2xl border p-4 sm:p-5 transition ${
                      formData.agreement
                        ? "border-blue-200 bg-blue-50/50 dark:border-blue-500/40 dark:bg-blue-500/10"
                        : "border-slate-200 bg-slate-50/70 dark:border-white/10 dark:bg-slate-950/50"
                    }`}
                  >
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={formData.agreement}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            agreement: e.target.checked,
                          }))
                        }
                        className="mt-1 h-5 w-5 accent-blue-600"
                      />

                      <div className="text-sm leading-7 text-slate-700 dark:text-slate-200">
                        I agree to pay a{" "}
                        <span className="font-bold text-slate-900 dark:text-white">
                          32% Placement, Facilitation & Verification Fee
                        </span>{" "}
                        for the{" "}
                        <span className="font-bold italic">
                          first two months
                        </span>{" "}
                        for each opportunity facilitated by{" "}
                        <span className="font-black">Saraswati Tutorials</span>.
                      </div>
                    </label>

                    {!formData.agreement && (
                      <p className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Please tick this to submit.
                      </p>
                    )}
                  </div>

                  {/* Attendance Agreement */}
                  <div
                    className={`rounded-2xl border p-4 sm:p-5 transition ${
                      formData.attendanceAgreement
                        ? "border-blue-200 bg-blue-50/50 dark:border-blue-500/40 dark:bg-blue-500/10"
                        : "border-slate-200 bg-slate-50/70 dark:border-white/10 dark:bg-slate-950/50"
                    }`}
                  >
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={formData.attendanceAgreement}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            attendanceAgreement: e.target.checked,
                          }))
                        }
                        className="mt-1 h-5 w-5 accent-blue-600"
                      />

                      <div className="text-sm leading-7 text-slate-700 dark:text-slate-200">
                        I agree to update my attendance after every class using the credentials provided by Saraswati Tutorials. Classes not marked in the portal will not be considered completed and may not be included for payment processing.{" "}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            setShowInstructionsModal((v) => !v);
                          }}
                          className="inline text-[10px] text-blue-600 font-bold underline underline-offset-2 hover:text-blue-800 cursor-pointer ml-0.5 leading-none"
                        >
                          {showInstructionsModal ? 'See less' : 'See more'}
                        </button>
                      </div>
                    </label>

                    {/* Inline expanded guidelines */}
                    {showInstructionsModal && (
                      <div className="mt-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm flex flex-col items-center p-2">
                        <img
                          src="/attendance_instructions.png"
                          alt="Attendance Guidelines"
                          className="h-auto object-contain rounded-lg"
                          style={{ maxHeight: "220px", maxWidth: "100%" }}
                        />
                        <p className="text-[10px] font-semibold text-slate-400 mt-1.5 text-center">
                          Follow these steps to submit your daily class logs.
                        </p>
                      </div>
                    )}

                    {!formData.attendanceAgreement && (
                      <p className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Please tick this to submit.
                      </p>
                    )}
                  </div>
                </div>

                <NavigationFooter>
                  <SecondaryButton onClick={goBack}>
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </SecondaryButton>
                  <PrimaryButton disabled={!isStep3Ready || loading || isAnyUploading} onClick={handleSubmit}>
                    {loading ? "Submitting..." : isAnyUploading ? "Uploading..." : "Confirm & Submit"}
                    {isAnyUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  </PrimaryButton>
                </NavigationFooter>
              </section>
            )}
            </div>
          </div>

          {/* WhatsApp community, as on the partial tutor form */}
          <div className="flex flex-col gap-4 rounded-3xl bg-emerald-50/80 p-5 ring-1 ring-emerald-100 dark:bg-emerald-500/[0.07] dark:ring-emerald-500/20 sm:flex-row sm:items-center sm:p-6">
            <div className="flex flex-1 items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#25D366] text-white shadow-md shadow-emerald-500/30">
                <WhatsAppIcon className="h-6 w-6" />
              </span>
              <span className="text-left">
                <span className="block text-[15px] font-bold text-slate-900 dark:text-white">Send me tuition leads on WhatsApp</span>
                <span className="mt-0.5 block text-sm text-slate-600 dark:text-slate-400">Join our tutor community. We don't spam, promise!</span>
              </span>
            </div>
            <a
              href={COMMUNITY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 text-sm font-bold text-white shadow-md shadow-emerald-500/25 transition hover:bg-[#1ebe5b]"
            >
              <WhatsAppIcon className="h-[18px] w-[18px]" />
              Join on WhatsApp
            </a>
          </div>
          </div>
        </div>
      </main>

      <SiteFooter city={defaultIsMumbai ? "Mumbai" : "Bangalore"} audience="tutor" />
      </div>

      <style>{`
        .animate-fadeIn {
          animation: fadeIn 0.28s ease both;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px) scale(0.99);
          }

          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>

      <TutorExistsDialog info={existsInfo} phone={formData.phone} onClose={() => setExistsInfo(null)} />

      <FeedbackWidget
        source="tutor-registration"
        contact={{ name: formData.name, phone: formData.phone }}
        step={step}
      />
    </>
  );
}

function StepHeader({ eyebrow, title, description }) {
  return (
    <div className="mb-7">
      <p className="mb-1.5 text-sm font-bold text-blue-700 dark:text-blue-300">{eyebrow}</p>
      <h2 style={DISPLAY_FONT} className="text-[1.75rem] font-semibold leading-tight text-slate-900 dark:text-white">
        {title}
      </h2>
      <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">{description}</p>
    </div>
  );
}

const fieldShell = (error) =>
  `flex items-center gap-3 rounded-2xl border bg-slate-50/70 px-4 transition focus-within:bg-white focus-within:ring-4 dark:bg-slate-950/50 dark:focus-within:bg-slate-950/80 ${
    error
      ? "border-rose-300 focus-within:border-rose-400 focus-within:ring-rose-100 dark:border-rose-500/50 dark:focus-within:ring-rose-500/20"
      : "border-slate-200 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-blue-100 dark:border-white/10 dark:hover:border-white/20 dark:focus-within:border-blue-400 dark:focus-within:ring-blue-500/20"
  }`;
const fieldText =
  "h-full w-full bg-transparent text-[15px] font-semibold text-slate-900 outline-none placeholder:font-medium placeholder:text-slate-400 disabled:cursor-not-allowed dark:text-white";

function FieldLabel({ label, required }) {
  return (
    <label className="mb-2 block text-sm font-bold text-slate-800 dark:text-slate-100">
      {label} {required && <span className="text-rose-500">*</span>}
    </label>
  );
}

function InputField({ icon: Icon, label, required, error, className = "", type = "text", ...props }) {
  return (
    <div className={className}>
      <FieldLabel label={label} required={required} />
      <div className={`${fieldShell(error)} ${type === "textarea" ? "min-h-28 items-start py-3" : "h-14"}`}>
        {Icon && <Icon className={`h-5 w-5 shrink-0 text-slate-400 ${type === "textarea" ? "mt-0.5" : ""}`} />}
        {type === "textarea" ? (
          <textarea {...props} rows={3} className={`${fieldText} resize-none`} />
        ) : (
          <input {...props} type={type} className={fieldText} />
        )}
      </div>
      {error && <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}

function SelectField({ icon: Icon, label, required, options, placeholder, error, className = "", ...props }) {
  return (
    <div className={className}>
      <FieldLabel label={label} required={required} />
      <div className={`${fieldShell(error)} h-14`}>
        {Icon && <Icon className="h-5 w-5 shrink-0 text-slate-400" />}
        <select {...props} className={`${fieldText} cursor-pointer`}>
          <option value="" className="dark:bg-slate-950 dark:text-white">{placeholder || "Select"}</option>
          {options.map((option) => (
            <option key={option} value={option} className="dark:bg-slate-950 dark:text-white">
              {option}
            </option>
          ))}
        </select>
      </div>
      {error && <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}

function SegmentedButtons({ value, options, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className={`min-w-24 ${chipClass(value === option.value)}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function FileUploadCard({
  icon: Icon,
  title,
  subtitle,
  required,
  inputId,
  file,
  preview,
  accept,
  onChange,
  uploadedUrl = "",
  uploading = false,
}) {
  // "done" = either a new File just selected OR a previously-uploaded Cloudinary URL
  const hasFile = Boolean(file);
  const hasUrl  = Boolean(uploadedUrl);
  const done    = hasFile || hasUrl;

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 transition ${
        uploading
          ? "border-blue-200 dark:border-blue-800/80 bg-blue-50 dark:bg-blue-950/20"
          : done
          ? "border-emerald-200 dark:border-emerald-800/80 bg-emerald-50 dark:bg-emerald-950/20"
          : "border-dashed border-slate-300 bg-slate-50/60 hover:border-blue-400 hover:bg-blue-50/40 dark:border-white/15 dark:bg-white/[0.02]"
      }`}
    >
      <input
        type="file"
        className="hidden"
        id={inputId}
        accept={accept}
        onChange={(e) => onChange(e.target.files?.[0] || null)}
      />

      <label htmlFor={inputId} className="block cursor-pointer">
        <div className="flex items-start justify-between gap-4">
          <div className="flex gap-4">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                uploading
                  ? "bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300"
                  : done
                  ? "bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300"
                  : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-100 dark:border-slate-700"
              }`}
            >
              {uploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Icon className="h-6 w-6" />}
            </div>

            <div>
              <p className="font-bold text-slate-900 dark:text-slate-100">
                {title} {required && <span className="text-red-500">*</span>}
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 dark:text-slate-400">{subtitle}</p>
            </div>
          </div>

          {uploading ? (
            <Loader2 className="h-6 w-6 text-blue-500 animate-spin" />
          ) : done ? (
            <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <UploadCloud className="h-6 w-6 text-slate-400 dark:text-slate-500" />
          )}
        </div>

        {preview && (
          <img
            src={preview}
            alt="Preview"
            className="mt-4 h-28 w-28 rounded-2xl object-cover ring-1 ring-slate-200 dark:ring-slate-800"
          />
        )}

        <div className="mt-4 rounded-xl bg-white/80 dark:bg-slate-800/80 px-4 py-2.5 text-sm font-semibold">
          {uploading ? (
            <span className="text-blue-600 dark:text-blue-400">Uploading securely…</span>
          ) : hasUrl && !hasFile ? (
            // Draft restored — show URL badge + open link
            <span className="flex items-center justify-between gap-2">
              <span className="text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" /> Previously uploaded — click to replace
              </span>
              <a
                href={uploadedUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-xs text-blue-600 dark:text-blue-400 underline font-bold"
              >
                Open ↗
              </a>
            </span>
          ) : hasFile ? (
            <span className="break-all text-emerald-700 dark:text-emerald-300">✓ {file.name}</span>
          ) : required ? (
            <span className="text-slate-600 dark:text-slate-300">Required — click to upload</span>
          ) : (
            <span className="text-slate-500 dark:text-slate-400">Optional — click to upload</span>
          )}
        </div>
      </label>
    </div>
  );
}

function ReviewCard({ title, icon: Icon, children }) {
  return (
    <div className={PANEL}>
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 dark:bg-white text-white dark:text-slate-950">
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">{title}</h3>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function ReviewRow({ label, value }) {
  return (
    <p className="text-sm leading-6">
      <span className="font-black text-slate-800 dark:text-slate-100 dark:text-slate-200">{label}: </span>
      <span className="text-slate-600 dark:text-slate-400">{value || "Not provided"}</span>
    </p>
  );
}

function NavigationFooter({ children }) {
  return (
    <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
      {children}
    </div>
  );
}

function PrimaryButton({ children, disabled, onClick }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`group inline-flex h-14 items-center justify-center gap-2 rounded-2xl px-8 text-base font-bold text-white transition focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 dark:focus-visible:ring-blue-500/40 ${
        disabled
          ? "cursor-not-allowed bg-slate-300 dark:bg-slate-700"
          : "bg-gradient-to-r from-blue-600 to-indigo-600 shadow-lg shadow-blue-600/25 hover:from-blue-700 hover:to-indigo-700 cursor-pointer"
      }`}
    >
      {children}
    </button>
  );
}

function SecondaryButton({ children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-7 text-base font-bold text-slate-700 transition hover:bg-slate-50 cursor-pointer dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
    >
      {children}
    </button>
  );
}
