import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  AlertTriangle,
  Map,
  Package,
  FileText,
  ClipboardList,
  Bell,
  User,
  Activity,
  CheckCircle,
  Clock,
  ShieldAlert,
  Search,
  Filter,
  MapPin,
  Truck,
  BarChart3,
  History,
  X,
  Sun,
  Moon,
  Users,
  Image as ImageIcon,
  Video,
  Plus,
  Eye,
  Send,
} from "lucide-react";
import { useIncidents } from "./useIncidents";
import OperatorActions from "./OperatorActions";
import TriageQueue from "./TriageQueue";
import IncidentMap from "./IncidentMap";
import { fetchMyReports, fileToDataUrl, getPosition, submitReport } from "./api";

/* =========================================================
   DATA
========================================================= */

const cities = ["Bhubaneswar", "Cuttack"];

const initialIncidents = [
  {
    id: 1001,
    city: "Cuttack",
    type: "Flood",
    location: "Banki, Cuttack",
    people: 120,
    priority: "P1",
    verification: "Verified",
    status: "Active",
    reporterName: "Rahul Das",
    photo: null,
    video: null,
    description:
      "Flood water has affected residential areas. Rescue support is required.",
  },
  {
    id: 1002,
    city: "Bhubaneswar",
    type: "Waterlogging",
    location: "Nayapalli, Bhubaneswar",
    people: 35,
    priority: "P2",
    verification: "Verified",
    status: "Responding",
    reporterName: "Amit Kumar",
    photo: null,
    video: null,
    description:
      "Heavy waterlogging reported in the area. Response team has been alerted.",
  },
  {
    id: 1003,
    city: "Cuttack",
    type: "Medical Emergency",
    location: "Badambadi, Cuttack",
    people: 8,
    priority: "P1",
    verification: "Verified",
    status: "Responding",
    reporterName: "rajesh Mohanty",
    photo: null,
    video: null,
    description:
      "Medical assistance required for affected residents.",
  },
  {
    id: 1004,
    city: "Bhubaneswar",
    type: "Fire",
    location: "Saheed Nagar, Bhubaneswar",
    people: 25,
    priority: "P1",
    verification: "Verified",
    status: "Active",
    reporterName: "Suman Behera",
    photo: null,
    video: null,
    description:
      "Fire emergency reported. Immediate response required.",
  },
  {
    id: 1005,
    city: "Cuttack",
    type: "Waterlogging",
    location: "Choudwar, Cuttack",
    people: 42,
    priority: "P2",
    verification: "Pending",
    status: "Pending",
    reporterName: "Rakesh Sahu",
    photo: null,
    video: null,
    description:
      "Waterlogging report is awaiting field verification.",
  },
  {
    id: 1006,
    city: "Bhubaneswar",
    type: "Medical Emergency",
    location: "Khandagiri, Bhubaneswar",
    people: 12,
    priority: "P2",
    verification: "Verified",
    status: "Responding",
    reporterName: "Neha Jena",
    photo: null,
    video: null,
    description:
      "Medical support has been requested for affected people.",
  },
];

const resources = [
  {
    id: "R-01",
    city: "Bhubaneswar",
    type: "Rescue Team",
    quantity: 3,
    status: "Available",
  },
  {
    id: "R-02",
    city: "Bhubaneswar",
    type: "Medical Unit",
    quantity: 2,
    status: "Available",
  },
  {
    id: "R-03",
    city: "Bhubaneswar",
    type: "Emergency Vehicle",
    quantity: 2,
    status: "Available",
  },
  {
    id: "R-04",
    city: "Cuttack",
    type: "Rescue Team",
    quantity: 2,
    status: "Available",
  },
  {
    id: "R-05",
    city: "Cuttack",
    type: "Medical Unit",
    quantity: 2,
    status: "Available",
  },
  {
    id: "R-06",
    city: "Cuttack",
    type: "Emergency Vehicle",
    quantity: 3,
    status: "Available",
  },
];

const navigation = [
  /* First, and the default landing page. An operator's shift is spent on a
   * queue, not an overview - so the queue is what opens. */
  { name: "Triage", icon: ClipboardList },
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Incidents", icon: AlertTriangle },
  { name: "Live Map", icon: Map },
  { name: "Resources", icon: Package },
  { name: "Reports", icon: FileText },
  { name: "Audit Log", icon: ClipboardList },
];

/* =========================================================
   COMMON COMPONENTS
========================================================= */

function Badge({ children, type = "neutral", isLight }) {
  const styles = {
    p1: isLight
      ? "bg-red-50 text-red-600 border-red-100"
      : "bg-red-500/10 text-red-400 border-red-500/20",

    p2: isLight
      ? "bg-amber-50 text-amber-600 border-amber-100"
      : "bg-amber-500/10 text-amber-400 border-amber-500/20",

    verified: isLight
      ? "bg-emerald-50 text-emerald-600 border-emerald-100"
      : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",

    pending: isLight
      ? "bg-amber-50 text-amber-600 border-amber-100"
      : "bg-amber-500/10 text-amber-400 border-amber-500/20",

    active: isLight
      ? "bg-red-50 text-red-600 border-red-100"
      : "bg-red-500/10 text-red-400 border-red-500/20",

    responding: isLight
      ? "bg-blue-50 text-blue-600 border-blue-100"
      : "bg-blue-500/10 text-blue-400 border-blue-500/20",

    neutral: isLight
      ? "bg-slate-100 text-slate-600 border-slate-200"
      : "bg-slate-800 text-slate-300 border-slate-700",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${styles[type]} ${type === "p1" ? "priority-badge-critical" : type === "p2" ? "priority-badge-high" : ""}`}
    >
      {children}
    </span>
  );
}

function AnimatedNumber({ value }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const target = Number(value) || 0;
    const duration = 420;
    const startTime = performance.now();

    const animate = (currentTime) => {
      const progress = Math.min((currentTime - startTime) / duration, 1);
      setDisplayValue(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) requestAnimationFrame(animate);
    };

    requestAnimationFrame(animate);
  }, [value]);

  return displayValue;
}

function StatusIndicator({ status }) {
  const indicatorClass = {
    Active: "status-indicator-active",
    Responding: "status-indicator-responding",
    Pending: "status-indicator-pending",
    Resolved: "status-indicator-resolved",
  }[status] || "status-indicator-pending";

  return <span className={`status-indicator ${indicatorClass}`} aria-hidden="true" />;
}

function StatCard({
  title,
  value,
  icon: Icon,
  description,
  type = "neutral",
  theme,
  isLight,
}) {
  const iconStyles = {
    red: isLight
      ? "bg-red-50 text-red-600"
      : "bg-red-500/10 text-red-400",

    amber: isLight
      ? "bg-amber-50 text-amber-600"
      : "bg-amber-500/10 text-amber-400",

    blue: isLight
      ? "bg-blue-50 text-blue-600"
      : "bg-blue-500/10 text-blue-400",

    green: isLight
      ? "bg-emerald-50 text-emerald-600"
      : "bg-emerald-500/10 text-emerald-400",

    neutral: isLight
      ? "bg-slate-100 text-slate-600"
      : "bg-slate-800 text-slate-300",
  };

  return (
    <div
      className={`dashboard-card rounded-2xl border p-5 shadow-sm transition-colors duration-200 ${theme.card}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className={`text-sm ${theme.muted}`}>{title}</p>

          <h3 className={`mt-2 text-3xl font-bold ${theme.heading}`}>
            <AnimatedNumber value={value} />
          </h3>

          {description && (
            <p className={`mt-2 text-xs ${theme.muted}`}>
              {description}
            </p>
          )}
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconStyles[type]}`}
        >
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   DASHBOARD
========================================================= */

function DashboardPage({
  theme,
  isLight,
  incidents,
  onIncidentClick,
  onNavigate,
}) {
  const p1 = incidents.filter((i) => i.priority === "P1").length;

  const availableResources = resources.reduce(
    (sum, resource) => sum + resource.quantity,
    0
  );

  return (
    <div className="dashboard-page space-y-6">
      <div>
        <p className={`text-sm ${theme.muted}`}>Control Center</p>

        <h1 className={`mt-1 text-2xl font-bold ${theme.heading}`}>
          Disaster Response Dashboard
        </h1>

        <p className={`mt-1 text-sm ${theme.muted}`}>
          Monitoring incidents across Bhubaneswar and Cuttack.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Incidents"
          value={incidents.length}
          icon={AlertTriangle}
          description="Current reported incidents"
          theme={theme}
          isLight={isLight}
          type="red"
        />

        <StatCard
          title="P1 Critical"
          value={p1}
          icon={ShieldAlert}
          description="Immediate response required"
          theme={theme}
          isLight={isLight}
          type="red"
        />

        <StatCard
          title="P2 High"
          value={incidents.filter((i) => i.priority === "P2").length}
          icon={Clock}
          description="High priority incidents"
          theme={theme}
          isLight={isLight}
          type="amber"
        />

        <StatCard
          title="Available Resources"
          value={availableResources}
          icon={Truck}
          description="Across both cities"
          theme={theme}
          isLight={isLight}
          type="green"
        />
      </div>

      <div
        className={`overflow-hidden rounded-2xl border shadow-sm ${theme.card}`}
      >
        <div className="flex flex-col justify-between gap-3 border-b p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className={`text-lg font-bold ${theme.heading}`}>
              Incident Queue
            </h2>

            <p className={`text-sm ${theme.muted}`}>
              Latest emergency reports
            </p>
          </div>

          <button
            onClick={() => onNavigate("Incidents")}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            View All
            <Eye size={16} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px]">
            <thead
              className={`border-b text-left text-xs uppercase tracking-wide ${theme.tableHeader}`}
            >
              <tr>
                <th className="px-5 py-4">Incident</th>
                <th className="px-5 py-4">Location</th>
                <th className="px-5 py-4">People Affected</th>
                <th className="px-5 py-4">Priority</th>
                <th className="px-5 py-4">Verification</th>
                <th className="px-5 py-4">Status</th>
              </tr>
            </thead>

            <tbody>
              {incidents.map((incident) => (
                <tr
                  key={incident.id}
                  onClick={() => onIncidentClick(incident)}
                  className={`cursor-pointer border-b transition ${theme.row}`}
                >
                  <td className="px-5 py-4">
                    <div>
                      <p className={`font-semibold ${theme.heading}`}>
                        {incident.type}
                      </p>

                      <p className={`text-xs ${theme.muted}`}>
                        #{incident.id}
                      </p>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <div
                      className={`flex items-center gap-2 text-sm ${theme.text}`}
                    >
                      <MapPin size={15} />
                      {incident.location}
                    </div>
                  </td>

                  <td className={`px-5 py-4 text-sm ${theme.text}`}>
                    {incident.people}
                  </td>

                  <td className="px-5 py-4">
                    <Badge
                      type={incident.priority.toLowerCase()}
                      isLight={isLight}
                    >
                      {incident.priority}
                    </Badge>
                  </td>

                  <td className="px-5 py-4">
                    <Badge
                      type={
                        incident.verification === "Verified"
                          ? "verified"
                          : "pending"
                      }
                      isLight={isLight}
                    >
                      {incident.verification}
                    </Badge>
                  </td>

                  <td className="px-5 py-4">
                    <Badge
                      type={incident.status.toLowerCase()}
                      isLight={isLight}
                    >
                      {incident.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div
          className={`rounded-2xl border p-5 ${theme.card}`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                isLight
                  ? "bg-blue-50 text-blue-600"
                  : "bg-blue-500/10 text-blue-400"
              }`}
            >
              <Map size={20} />
            </div>

            <div>
              <h3 className={`font-semibold ${theme.heading}`}>
                Live Situation Map
              </h3>

              <p className={`text-sm ${theme.muted}`}>
                View active incidents geographically.
              </p>
            </div>
          </div>

          <div className={`mt-5 flex h-28 items-center justify-around overflow-hidden rounded-xl border ${isLight ? "border-slate-200 bg-slate-50" : "border-slate-800 bg-slate-950"}`}>
            {cities.map((city) => {
              const cityCount = incidents.filter((incident) => incident.city === city).length;
              return (
                <div key={city} className="flex flex-col items-center gap-2">
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-full border-4 border-red-500/20 bg-red-600 text-white shadow-lg shadow-red-600/20">
                    <MapPin size={20} />
                    <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-slate-950 text-[10px] font-bold text-white">
                      {cityCount}
                    </span>
                  </div>
                  <span className={`text-xs font-semibold ${theme.text}`}>{city}</span>
                </div>
              );
            })}
          </div>

          <button
            onClick={() => onNavigate("Live Map")}
            className={`mt-4 w-full rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${theme.button}`}
          >
            Open Live Map
          </button>
        </div>

        <div
          className={`rounded-2xl border p-5 ${theme.card}`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                isLight
                  ? "bg-emerald-50 text-emerald-600"
                  : "bg-emerald-500/10 text-emerald-400"
              }`}
            >
              <Truck size={20} />
            </div>

            <div>
              <h3 className={`font-semibold ${theme.heading}`}>
                Resource Availability
              </h3>

              <p className={`text-sm ${theme.muted}`}>
                Check available emergency resources.
              </p>
            </div>
          </div>

          <button
            onClick={() => onNavigate("Resources")}
            className={`mt-4 w-full rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${theme.button}`}
          >
            View Resources
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   INCIDENT REPORT FORM
========================================================= */

function ReportIncidentPage({
  theme,
  isLight,
  onBack,
  onSubmitted,
  onReported,
}) {
  const [formData, setFormData] = useState({
    reporterName: "",
    city: "Bhubaneswar",
    type: "Flood",
    location: "",
    people: "",
    priority: "P2",
    description: "",
    photo: null,
    video: null,
  });

  const [photoPreview, setPhotoPreview] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const updateField = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handlePhoto = (file) => {
    if (!file) return;

    updateField("photo", file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const [sending, setSending] = useState(false);

  /* THIS USED TO SHOW A GREEN TICK AND THROW THE REPORT AWAY.
   *
   * It validated the fields, set submitted=true, and never sent the data
   * anywhere - not to a server, not even to local state. For an app about
   * dispatching ambulances, telling someone "reported" while recording
   * nothing is the single worst thing it could do.
   *
   * It now reaches the backend, and the success screen only appears if the
   * backend actually accepted it. */
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.reporterName.trim()) {
      alert("Please enter your name.");
      return;
    }

    if (!formData.location.trim()) {
      alert("Please enter incident location.");
      return;
    }

    if (!formData.description.trim()) {
      alert("Please describe the incident.");
      return;
    }

    setSending(true);
    try {
      const text = [
        `${formData.type} reported at ${formData.location}`,
        formData.city ? `, ${formData.city}` : "",
        formData.people ? `. ${formData.people} people affected` : "",
        `. ${formData.description}`,
      ].join("");

      /* A report without coordinates can't be plotted or dispatched to - it
       * waits for a human to place it. Ask; take no for an answer. */
      const position = await getPosition();
      const photo = await fileToDataUrl(formData.photo);

      await submitReport({
        text,
        lat: position?.lat,
        lng: position?.lng,
        place: formData.location,
        photos: photo ? [photo] : [],
        source: "web",
        reportedBy: formData.reporterName,
      });

      onReported?.();
      setSubmitted(true);
      setTimeout(() => {
        if (onSubmitted) onSubmitted();
      }, 1200);
    } catch (err) {
      console.error("report failed", err);
      /* DO NOT CLAIM NOTHING WAS RECORDED.
       *
       * We cannot know that. A request that times out on a waking server is
       * very often delivered anyway - which is exactly what happened: the
       * server logged 200, the browser gave up, and this message told the
       * person their report had vanished. They submitted again.
       *
       * Say what is true - we did not get a confirmation - and give them the
       * channel that does not depend on this website. */
      alert(
        "We didn't get a confirmation back.\n\n" +
          "Your report may still have gone through — check My Reports before " +
          "sending it again.\n\n" +
          "If this is urgent, message +1 555 663-4460 on WhatsApp, or call 112."
      );
    } finally {
      setSending(false);
    }
  };

  if (submitted) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div
          className={`w-full max-w-lg rounded-3xl border p-8 text-center shadow-sm ${theme.card}`}
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white">
            <CheckCircle size={32} />
          </div>

          <h2 className={`mt-5 text-2xl font-bold ${theme.heading}`}>
            Incident Report Submitted
          </h2>

          <p className={`mt-2 text-sm ${theme.muted}`}>
            Your incident report has been recorded successfully.
          </p>

          <div
            className={`mt-6 rounded-2xl border p-4 text-left ${theme.subtle}`}
          >
            <p className={`text-sm ${theme.muted}`}>
              Reported By
            </p>

            <p className={`font-semibold ${theme.heading}`}>
              {formData.reporterName}
            </p>

            <p className={`mt-3 text-sm ${theme.muted}`}>
              Location
            </p>

            <p className={`font-semibold ${theme.heading}`}>
              {formData.location}, {formData.city}
            </p>

            <div className="mt-3 flex gap-2">
              {formData.photo && (
                <Badge type="verified" isLight={isLight}>
                  Photo Attached
                </Badge>
              )}

              {formData.video && (
                <Badge type="responding" isLight={isLight}>
                  Video Attached
                </Badge>
              )}
            </div>
          </div>

          <button
            onClick={onBack}
            className="mt-6 w-full rounded-xl bg-red-600 px-4 py-3 font-semibold text-white hover:bg-red-700"
          >
            Back to Incidents
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className={`text-sm ${theme.muted}`}>
            Emergency Reporting
          </p>

          <h1 className={`mt-1 text-2xl font-bold ${theme.heading}`}>
            Report an Incident
          </h1>

          <p className={`mt-1 text-sm ${theme.muted}`}>
            Provide incident details and supporting area evidence.
          </p>
        </div>

        <button
          onClick={onBack}
          className={`rounded-xl border p-2.5 transition ${theme.button}`}
        >
          <X size={19} />
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className={`rounded-2xl border p-6 shadow-sm ${theme.card}`}
      >
        <div className="grid gap-5 md:grid-cols-2">
          {/* Reporter Name */}
          <div>
            <label
              className={`mb-2 block text-sm font-semibold ${theme.heading}`}
            >
              Your Name *
            </label>

            <input
              type="text"
              value={formData.reporterName}
              onChange={(e) =>
                updateField("reporterName", e.target.value)
              }
              placeholder="Enter your name"
              className={`w-full rounded-xl border px-4 py-3 outline-none transition ${theme.input}`}
            />

            <p className={`mt-1.5 text-xs ${theme.muted}`}>
              Your name will be attached to this incident report.
            </p>
          </div>

          {/* City */}
          <div>
            <label
              className={`mb-2 block text-sm font-semibold ${theme.heading}`}
            >
              City *
            </label>

            <select
              value={formData.city}
              onChange={(e) =>
                updateField("city", e.target.value)
              }
              className={`w-full rounded-xl border px-4 py-3 outline-none ${theme.input}`}
            >
              {cities.map((city) => (
                <option key={city}>{city}</option>
              ))}
            </select>
          </div>

          {/* Incident Type */}
          <div>
            <label
              className={`mb-2 block text-sm font-semibold ${theme.heading}`}
            >
              Incident Type *
            </label>

            <select
              value={formData.type}
              onChange={(e) =>
                updateField("type", e.target.value)
              }
              className={`w-full rounded-xl border px-4 py-3 outline-none ${theme.input}`}
            >
              <option>Flood</option>
              <option>Waterlogging</option>
              <option>Fire</option>
              <option>Medical Emergency</option>
              <option>Building Collapse</option>
              <option>Road Accident</option>
              <option>Other</option>
            </select>
          </div>

          {/* Priority */}
          <div>
            <label
              className={`mb-2 block text-sm font-semibold ${theme.heading}`}
            >
              Priority *
            </label>

            <select
              value={formData.priority}
              onChange={(e) =>
                updateField("priority", e.target.value)
              }
              className={`w-full rounded-xl border px-4 py-3 outline-none ${theme.input}`}
            >
              <option value="P1">P1 - Critical</option>
              <option value="P2">P2 - High</option>
            </select>
          </div>

          {/* Location */}
          <div className="md:col-span-2">
            <label
              className={`mb-2 block text-sm font-semibold ${theme.heading}`}
            >
              Incident Location *
            </label>

            <div className="relative">
              <MapPin
                size={18}
                className={`absolute left-4 top-1/2 -translate-y-1/2 ${theme.muted}`}
              />

              <input
                type="text"
                value={formData.location}
                onChange={(e) =>
                  updateField("location", e.target.value)
                }
                placeholder="Area / locality / landmark"
                className={`w-full rounded-xl border py-3 pl-11 pr-4 outline-none ${theme.input}`}
              />
            </div>
          </div>

          {/* People */}
          <div>
            <label
              className={`mb-2 block text-sm font-semibold ${theme.heading}`}
            >
              People Affected
            </label>

            <input
              type="number"
              min="0"
              value={formData.people}
              onChange={(e) =>
                updateField("people", e.target.value)
              }
              placeholder="Approximate number"
              className={`w-full rounded-xl border px-4 py-3 outline-none ${theme.input}`}
            />
          </div>

          {/* Description */}
          <div className="md:col-span-2">
            <label
              className={`mb-2 block text-sm font-semibold ${theme.heading}`}
            >
              Incident Description *
            </label>

            <textarea
              rows={5}
              value={formData.description}
              onChange={(e) =>
                updateField("description", e.target.value)
              }
              placeholder="Describe what is happening, current danger, people needing help, etc."
              className={`w-full resize-none rounded-xl border px-4 py-3 outline-none ${theme.input}`}
            />
          </div>
        </div>

        {/* Evidence */}
        <div className={`my-7 border-t pt-7 ${theme.border}`}>
          <div className="mb-5">
            <h3 className={`text-lg font-bold ${theme.heading}`}>
              Photos of the area{" "}
              <span className={`text-sm font-normal ${theme.muted}`}>
                — optional
              </span>
            </h3>

            <p className={`mt-1 text-sm ${theme.muted}`}>
              A photo tells the response team more than any description can.
            </p>

            {/* Said plainly, because someone will otherwise climb somewhere
                dangerous to get a better angle for us. */}
            <p className="mt-2 text-sm font-medium text-amber-500">
              Only if you are safe to do so. Never put yourself at risk to take
              a photo — your report is already enough.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {/* PHOTO */}
            <div>
              <label
                className={`mb-2 block text-sm font-semibold ${theme.heading}`}
              >
                Area Photo
              </label>

              <label
                className={`flex min-h-[190px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition ${
                  isLight
                    ? "border-slate-200 bg-slate-50 hover:border-red-300 hover:bg-red-50/40"
                    : "border-slate-700 bg-slate-900/60 hover:border-red-500/50 hover:bg-slate-900"
                }`}
              >
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Area preview"
                    className="h-36 w-full rounded-xl object-cover"
                  />
                ) : (
                  <>
                    <div
                      className={`mb-3 flex h-12 w-12 items-center justify-center rounded-xl ${
                        isLight
                          ? "bg-white text-red-600"
                          : "bg-slate-800 text-red-400"
                      }`}
                    >
                      <ImageIcon size={22} />
                    </div>

                    <p className={`font-semibold ${theme.heading}`}>
                      Upload Area Photo
                    </p>

                    <p className={`mt-1 text-xs ${theme.muted}`}>
                      JPG, PNG or WEBP
                    </p>
                  </>
                )}

                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handlePhoto(e.target.files?.[0])
                  }
                />
              </label>
            </div>

            {/* VIDEO */}
            <div>
              <label
                className={`mb-2 block text-sm font-semibold ${theme.heading}`}
              >
                Area Video
              </label>

              <label
                className={`flex min-h-[190px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition ${
                  isLight
                    ? "border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-blue-50/40"
                    : "border-slate-700 bg-slate-900/60 hover:border-blue-500/50 hover:bg-slate-900"
                }`}
              >
                <div
                  className={`mb-3 flex h-12 w-12 items-center justify-center rounded-xl ${
                    isLight
                      ? "bg-white text-blue-600"
                      : "bg-slate-800 text-blue-400"
                  }`}
                >
                  <Video size={22} />
                </div>

                <p className={`font-semibold ${theme.heading}`}>
                  {formData.video
                    ? formData.video.name
                    : "Upload Area Video"}
                </p>

                <p className={`mt-1 text-xs ${theme.muted}`}>
                  MP4, MOV or WEBM
                </p>

                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) =>
                    updateField(
                      "video",
                      e.target.files?.[0] || null
                    )
                  }
                />
              </label>
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onBack}
            className={`rounded-xl border px-5 py-3 font-semibold transition ${theme.button}`}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-red-700"
          >
            <Send size={17} />
            Submit Incident Report
          </button>
        </div>
      </form>
    </div>
  );
}

/* =========================================================
   INCIDENTS PAGE
========================================================= */

function IncidentsPage({
  theme,
  isLight,
  incidents,
  onIncidentClick,
  onReportIncident,
}) {
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [verificationFilter, setVerificationFilter] =
    useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const filteredIncidents = useMemo(() => {
    return incidents.filter((incident) => {
      const searchMatch =
        incident.type
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        incident.location
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        incident.reporterName
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        String(incident.id).includes(search);

      const cityMatch =
        cityFilter === "All" || incident.city === cityFilter;

      const priorityMatch =
        priorityFilter === "All" ||
        incident.priority === priorityFilter;

      const verificationMatch =
        verificationFilter === "All" ||
        incident.verification === verificationFilter;

      const statusMatch =
        statusFilter === "All" ||
        incident.status === statusFilter;

      return (
        searchMatch &&
        cityMatch &&
        priorityMatch &&
        verificationMatch &&
        statusMatch
      );
    });
  }, [
    incidents,
    search,
    cityFilter,
    priorityFilter,
    verificationFilter,
    statusFilter,
  ]);

  return (
    <div className="dashboard-page space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <p className={`text-sm ${theme.muted}`}>
            Emergency Management
          </p>

          <h1 className={`mt-1 text-2xl font-bold ${theme.heading}`}>
            Incident Management
          </h1>

          <p className={`mt-1 text-sm ${theme.muted}`}>
            Search, filter and inspect disaster incidents.
          </p>
        </div>

        <button
          onClick={onReportIncident}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white hover:bg-red-700"
        >
          <Plus size={17} />
          Report Incident
        </button>
      </div>

      <div
        className={`rounded-2xl border p-4 shadow-sm ${theme.card}`}
      >
        <div className="grid gap-3 xl:grid-cols-5">
          <div className="relative xl:col-span-2">
            <Search
              size={18}
              className={`absolute left-4 top-1/2 -translate-y-1/2 ${theme.muted}`}
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search incident, location, reporter..."
              className={`w-full rounded-xl border py-3 pl-11 pr-4 outline-none ${theme.input}`}
            />
          </div>

          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className={`rounded-xl border px-4 py-3 outline-none ${theme.input}`}
          >
            <option value="All">All Cities</option>
            {cities.map((city) => (
              <option key={city}>{city}</option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className={`rounded-xl border px-4 py-3 outline-none ${theme.input}`}
          >
            <option value="All">All Priority</option>
            <option value="P1">P1 - Critical</option>
            <option value="P2">P2 - High</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={`rounded-xl border px-4 py-3 outline-none ${theme.input}`}
          >
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Responding">Responding</option>
            <option value="Pending">Pending</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <Filter size={16} className={theme.muted} />

          {["All", "Verified", "Pending"].map((value) => (
            <button
              key={value}
              onClick={() => setVerificationFilter(value)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                verificationFilter === value
                  ? "border-red-500 bg-red-600 text-white"
                  : theme.button
              }`}
            >
              {value === "All"
                ? "All Verification"
                : value}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`overflow-hidden rounded-2xl border shadow-sm ${theme.card}`}
      >
        <div className="flex items-center justify-between border-b p-5">
          <div>
            <h2 className={`font-bold ${theme.heading}`}>
              Incident Records
            </h2>

            <p className={`text-sm ${theme.muted}`}>
              {filteredIncidents.length} incident
              {filteredIncidents.length !== 1 ? "s" : ""} found
            </p>
          </div>

          <Activity size={20} className={theme.muted} />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px]">
            <thead
              className={`border-b text-left text-xs uppercase tracking-wide ${theme.tableHeader}`}
            >
              <tr>
                <th className="px-5 py-4">Incident</th>
                <th className="px-5 py-4">Location</th>
                <th className="px-5 py-4">Reported By</th>
                <th className="px-5 py-4">People</th>
                <th className="px-5 py-4">Priority</th>
                <th className="px-5 py-4">Verification</th>
                <th className="px-5 py-4">Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredIncidents.map((incident) => (
                <tr
                  key={incident.id}
                  onClick={() => onIncidentClick(incident)}
                  className={`cursor-pointer border-b transition ${theme.row}`}
                >
                  <td className="px-5 py-4">
                    <p className={`font-semibold ${theme.heading}`}>
                      {incident.type}
                    </p>

                    <p className={`text-xs ${theme.muted}`}>
                      #{incident.id}
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    <div
                      className={`flex items-center gap-2 ${theme.text}`}
                    >
                      <MapPin size={15} />
                      {incident.location}
                    </div>
                  </td>

                  <td className={`px-5 py-4 ${theme.text}`}>
                    <div className="flex items-center gap-2">
                      <User size={15} />
                      {incident.reporterName}
                    </div>
                  </td>

                  <td className={`px-5 py-4 ${theme.text}`}>
                    {incident.people}
                  </td>

                  <td className="px-5 py-4">
                    <Badge
                      type={incident.priority.toLowerCase()}
                      isLight={isLight}
                    >
                      {incident.priority}
                    </Badge>
                  </td>

                  <td className="px-5 py-4">
                    <Badge
                      type={
                        incident.verification === "Verified"
                          ? "verified"
                          : "pending"
                      }
                      isLight={isLight}
                    >
                      {incident.verification}
                    </Badge>
                  </td>

                  <td className="px-5 py-4">
                      <Badge
                      type={incident.status.toLowerCase()}
                      isLight={isLight}
                    >
                        <StatusIndicator status={incident.status} />
                      {incident.status}
                    </Badge>
                  </td>
                </tr>
              ))}

              {filteredIncidents.length === 0 && (
                <tr>
                  <td
                    colSpan="7"
                    className={`px-5 py-14 text-center ${theme.muted}`}
                  >
                    No incidents found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   LIVE MAP
========================================================= */

function LiveMapPage({ theme, isLight, incidents, onOpen }) {
  /* WHAT THIS USED TO BE
   *   A dotted CSS background with two pins at hardcoded percentages, both
   *   labelled "3 incidents" no matter what the data said. It looked like a
   *   map and knew nothing - the pin for Cuttack sat at left:65% whether
   *   there were forty incidents there or none.
   *
   * Every incident now carries real coordinates, and leaflet + react-leaflet
   * were already in package.json, so this is a real OpenStreetMap view of
   * where people actually reported from. */
  const located = (incidents || []).filter(
    (i) => typeof i.lat === "number" && typeof i.lng === "number"
  );
  const unplaced = (incidents?.length ?? 0) - located.length;

  return (
    <div className="space-y-6">
      <div>
        <p className={`text-sm ${theme.muted}`}>Situational Awareness</p>

        <h1 className={`mt-1 text-2xl font-bold ${theme.heading}`}>Live Map</h1>

        <p className={`mt-1 text-sm ${theme.muted}`}>
          {located.length} incident{located.length === 1 ? "" : "s"} plotted
          across Bhubaneswar and Cuttack.
          {/* A missing pin is a person whose location we never got. Saying so is
            * more useful than a map that quietly draws fewer circles. */}
          {unplaced > 0 && (
            <span className="text-amber-500">
              {" "}
              {unplaced} report{unplaced === 1 ? "" : "s"} could not be placed —
              no location yet.
            </span>
          )}
        </p>
      </div>

      <IncidentMap
        incidents={incidents || []}
        isLight={isLight}
        height={620}
        onSelect={onOpen}
      />
    </div>
  );
}

function MapMarker({
  label,
  incidents: count,
  type,
  isLight,
}) {
  return (
    <div className="flex flex-col items-center">
      <div
        className={`relative flex h-14 w-14 items-center justify-center rounded-full border-4 border-white shadow-xl ${
          type === "critical"
            ? "bg-red-600"
            : "bg-amber-500"
        }`}
      >
        <MapPin size={25} className="text-white" />

        <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-slate-950 text-xs font-bold text-white">
          {count}
        </span>
      </div>

      <div
        className={`mt-2 rounded-lg px-3 py-1.5 text-xs font-semibold shadow ${
          isLight
            ? "bg-white text-slate-900"
            : "bg-slate-900 text-white"
        }`}
      >
        {label}
      </div>
    </div>
  );
}

/* =========================================================
   RESOURCES
========================================================= */

function ResourcesPage({ theme, isLight }) {
  const [city, setCity] = useState("All");

  const filteredResources =
    city === "All"
      ? resources
      : resources.filter((r) => r.city === city);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className={`text-sm ${theme.muted}`}>
            Response Capacity
          </p>

          <h1 className={`mt-1 text-2xl font-bold ${theme.heading}`}>
            Resources
          </h1>

          <p className={`mt-1 text-sm ${theme.muted}`}>
            Emergency resources available in the operational area.
          </p>
        </div>

        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className={`rounded-xl border px-4 py-2.5 outline-none ${theme.input}`}
        >
          <option value="All">All Cities</option>

          {cities.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filteredResources.map((resource) => (
          <div
            key={resource.id}
            className={`rounded-2xl border p-5 shadow-sm ${theme.card}`}
          >
            <div className="flex items-start justify-between">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                  isLight
                    ? "bg-blue-50 text-blue-600"
                    : "bg-blue-500/10 text-blue-400"
                }`}
              >
                {resource.type === "Emergency Vehicle" ? (
                  <Truck size={21} />
                ) : resource.type === "Medical Unit" ? (
                  <Activity size={21} />
                ) : (
                  <Users size={21} />
                )}
              </div>

              <Badge type="verified" isLight={isLight}>
                {resource.status}
              </Badge>
            </div>

            <h3 className={`mt-5 text-lg font-bold ${theme.heading}`}>
              {resource.type}
            </h3>

            <p className={`mt-1 text-sm ${theme.muted}`}>
              {resource.city}
            </p>

            <div
              className={`mt-5 flex items-end justify-between border-t pt-4 ${theme.border}`}
            >
              <div>
                <p className={`text-xs ${theme.muted}`}>
                  Available Units
                </p>

                <p className={`text-3xl font-bold ${theme.heading}`}>
                  {resource.quantity}
                </p>
              </div>

              <p className={`text-xs ${theme.muted}`}>
                ID: {resource.id}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =========================================================
   REPORTS
========================================================= */

function ReportsPage({ theme, isLight, incidents }) {
  const cityStats = cities.map((city) => {
    const cityIncidents = incidents.filter(
      (incident) => incident.city === city
    );

    return {
      city,
      incidents: cityIncidents.length,
      p1: cityIncidents.filter(
        (i) => i.priority === "P1"
      ).length,
      people: cityIncidents.reduce(
        (sum, incident) => sum + incident.people,
        0
      ),
      responding: cityIncidents.filter(
        (i) => i.status === "Responding"
      ).length,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <p className={`text-sm ${theme.muted}`}>Analytics</p>

        <h1 className={`mt-1 text-2xl font-bold ${theme.heading}`}>
          Reports
        </h1>

        <p className={`mt-1 text-sm ${theme.muted}`}>
          Disaster response summary for Bhubaneswar and Cuttack.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {cityStats.map((stat) => (
          <div
            key={stat.city}
            className={`rounded-2xl border p-6 shadow-sm ${theme.card}`}
          >
            <div className="flex items-center justify-between">
              <h2 className={`text-lg font-bold ${theme.heading}`}>
                {stat.city}
              </h2>

              <BarChart3 size={21} className={theme.muted} />
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4">
              <ReportMetric
                title="Incidents"
                value={stat.incidents}
                theme={theme}
              />

              <ReportMetric
                title="P1 Critical"
                value={stat.p1}
                theme={theme}
              />

              <ReportMetric
                title="People Affected"
                value={stat.people}
                theme={theme}
              />

              <ReportMetric
                title="Responding"
                value={stat.responding}
                theme={theme}
              />
            </div>
          </div>
        ))}
      </div>

      <div
        className={`rounded-2xl border p-6 shadow-sm ${theme.card}`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl ${
              isLight
                ? "bg-purple-50 text-purple-600"
                : "bg-purple-500/10 text-purple-400"
            }`}
          >
            <FileText size={21} />
          </div>

          <div>
            <h2 className={`font-bold ${theme.heading}`}>
              Response Overview
            </h2>

            <p className={`text-sm ${theme.muted}`}>
              Current operational snapshot
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <ProgressRow
            label="Verified Incidents"
            value={
              (incidents.filter(
                (i) => i.verification === "Verified"
              ).length /
                incidents.length) *
              100
            }
            theme={theme}
          />

          <ProgressRow
            label="Response Activated"
            value={
              (incidents.filter(
                (i) => i.status === "Responding"
              ).length /
                incidents.length) *
              100
            }
            theme={theme}
          />

          <ProgressRow
            label="Critical Incidents"
            value={
              (incidents.filter(
                (i) => i.priority === "P1"
              ).length /
                incidents.length) *
              100
            }
            theme={theme}
          />
        </div>
      </div>
    </div>
  );
}

function ReportMetric({ title, value, theme }) {
  return (
    <div className={`rounded-xl p-4 ${theme.subtle}`}>
      <p className={`text-xs ${theme.muted}`}>{title}</p>

      <p className={`mt-1 text-2xl font-bold ${theme.heading}`}>
        {value}
      </p>
    </div>
  );
}

function ProgressRow({ label, value, theme }) {
  return (
    <div>
      <div className="mb-2 flex justify-between">
        <span className={`text-sm font-medium ${theme.text}`}>
          {label}
        </span>

        <span className={`text-sm ${theme.muted}`}>
          {Math.round(value)}%
        </span>
      </div>

      <div
        className={`h-2 overflow-hidden rounded-full ${theme.progressBg}`}
      >
        <div
          className="h-full rounded-full bg-red-600 transition-all"
          style={{ width: `${Math.min(value, 100)}%` }}
        />
      </div>
    </div>
  );
}

/* =========================================================
   AUDIT LOG
========================================================= */

function AuditLogPage({ theme, isLight }) {
  const logs = [
    {
      id: 1,
      action: "Incident Verified",
      incident: "#1001",
      city: "Cuttack",
      user: "Control Room",
      time: "2 min ago",
      type: "verified",
    },
    {
      id: 2,
      action: "Resource Assigned",
      incident: "#1003",
      city: "Cuttack",
      user: "Response Team",
      time: "8 min ago",
      type: "resource",
    },
    {
      id: 3,
      action: "Incident Reported",
      incident: "#1004",
      city: "Bhubaneswar",
      user: "Emergency Desk",
      time: "14 min ago",
      type: "incident",
    },
    {
      id: 4,
      action: "Status Updated",
      incident: "#1002",
      city: "Bhubaneswar",
      user: "Control Room",
      time: "21 min ago",
      type: "status",
    },
    {
      id: 5,
      action: "Incident Reported",
      incident: "#1005",
      city: "Cuttack",
      user: "Citizen Report",
      time: "28 min ago",
      type: "incident",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className={`text-sm ${theme.muted}`}>
          System Activity
        </p>

        <h1 className={`mt-1 text-2xl font-bold ${theme.heading}`}>
          Audit Log
        </h1>

        <p className={`mt-1 text-sm ${theme.muted}`}>
          Track important actions performed within the response system.
        </p>
      </div>

      <div
        className={`overflow-hidden rounded-2xl border shadow-sm ${theme.card}`}
      >
        {logs.map((log) => (
          <div
            key={log.id}
            className={`flex gap-4 border-b p-5 last:border-b-0 ${theme.row}`}
          >
            <div
              className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                log.type === "verified"
                  ? isLight
                    ? "bg-emerald-50 text-emerald-600"
                    : "bg-emerald-500/10 text-emerald-400"
                  : log.type === "resource"
                  ? isLight
                    ? "bg-blue-50 text-blue-600"
                    : "bg-blue-500/10 text-blue-400"
                  : isLight
                  ? "bg-red-50 text-red-600"
                  : "bg-red-500/10 text-red-400"
              }`}
            >
              {log.type === "verified" ? (
                <CheckCircle size={19} />
              ) : log.type === "resource" ? (
                <Truck size={19} />
              ) : (
                <History size={19} />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-col justify-between gap-1 sm:flex-row">
                <div>
                  <p className={`font-semibold ${theme.heading}`}>
                    {log.action}
                  </p>

                  <p className={`mt-1 text-sm ${theme.muted}`}>
                    {log.incident} · {log.city} · {log.user}
                  </p>
                </div>

                <span className={`text-xs ${theme.muted}`}>
                  {log.time}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =========================================================
   INCIDENT DETAIL PANEL
========================================================= */

function IncidentDetailPanel({
  incident,
  theme,
  isLight,
  onClose,
  officer = "Control Room",
  onChanged,
}) {
  const [assigned, setAssigned] = useState(false);

  if (!incident) return null;

  return (
    <>
      <div
        className={`incident-overlay fixed inset-0 z-40 ${
          isLight ? "bg-slate-900/20" : "bg-black/60"
        }`}
        onClick={onClose}
      />

      <aside
        className={`incident-panel fixed right-0 top-0 z-50 h-full w-full max-w-xl overflow-y-auto border-l shadow-2xl ${
          isLight
            ? "border-slate-200 bg-white"
            : "border-slate-800 bg-slate-950"
        }`}
      >
        <div
          className={`sticky top-0 z-10 flex items-center justify-between border-b px-6 py-5 backdrop-blur ${
            isLight
              ? "border-slate-200 bg-white/95"
              : "border-slate-800 bg-slate-950/95"
          }`}
        >
          <div>
            <p
              className={`text-xs uppercase tracking-wide ${theme.muted}`}
            >
              Incident #{incident.id}
            </p>

            <h2 className={`mt-1 text-xl font-bold ${theme.heading}`}>
              {incident.type}
            </h2>
          </div>

          <button
            onClick={onClose}
            className={`rounded-xl border p-2 transition ${theme.button}`}
          >
            <X size={19} />
          </button>
        </div>

        <div className="space-y-6 p-6">
          {/* Status */}
          <div className="flex flex-wrap gap-2">
            <Badge
              type={incident.priority.toLowerCase()}
              isLight={isLight}
            >
              {incident.priority}
            </Badge>

            <Badge
              type={
                incident.verification === "Verified"
                  ? "verified"
                  : "pending"
              }
              isLight={isLight}
            >
              {incident.verification}
            </Badge>

            <Badge
              type={incident.status.toLowerCase()}
              isLight={isLight}
            >
              {incident.status}
            </Badge>
          </div>

          {/* Location */}
          <div
            className={`rounded-2xl border p-5 ${theme.subtle}`}
          >
            <div className="flex items-start gap-3">
              <MapPin
                size={20}
                className="mt-0.5 text-red-500"
              />

              <div>
                <p className={`text-xs ${theme.muted}`}>
                  Location
                </p>

                <p className={`mt-1 font-semibold ${theme.heading}`}>
                  {incident.location}
                </p>

                <p className={`mt-1 text-sm ${theme.muted}`}>
                  {incident.city}
                </p>
              </div>
            </div>
          </div>

          {/* Incident details */}
          <div className="grid grid-cols-2 gap-4">
            <DetailBox
              label="People Affected"
              value={incident.people}
              icon={Users}
              theme={theme}
            />

            <DetailBox
              label="Incident Type"
              value={incident.type}
              icon={AlertTriangle}
              theme={theme}
            />
          </div>

          {/* Reporter */}
          <div>
            <h3 className={`mb-3 font-bold ${theme.heading}`}>
              Reporter Information
            </h3>

            <div
              className={`rounded-2xl border p-5 ${theme.card}`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-full ${
                    isLight
                      ? "bg-slate-100 text-slate-600"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  <User size={20} />
                </div>

                <div>
                  <p className={`text-xs ${theme.muted}`}>
                    Reported By
                  </p>

                  <p className={`font-semibold ${theme.heading}`}>
                    {incident.reporterName || "Anonymous"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Evidence */}
          <div>
            <h3 className={`mb-3 font-bold ${theme.heading}`}>
              Area Evidence
            </h3>

            <div className="space-y-4">
              {incident.photo ? (
                <div>
                  <p className={`mb-2 text-xs ${theme.muted}`}>
                    Uploaded Photo
                  </p>

                  <img
                    src={
                      typeof incident.photo === "string"
                        ? incident.photo
                        : URL.createObjectURL(incident.photo)
                    }
                    alt="Incident area"
                    className="h-64 w-full rounded-2xl object-cover"
                  />
                </div>
              ) : (
                <div
                  className={`flex items-center gap-3 rounded-2xl border p-4 ${theme.subtle}`}
                >
                  <ImageIcon
                    size={19}
                    className={theme.muted}
                  />

                  <p className={`text-sm ${theme.muted}`}>
                    No area photo uploaded.
                  </p>
                </div>
              )}

              {incident.video ? (
                <div>
                  <p className={`mb-2 text-xs ${theme.muted}`}>
                    Uploaded Video
                  </p>

                  <video
                    controls
                    src={
                      typeof incident.video === "string"
                        ? incident.video
                        : URL.createObjectURL(incident.video)
                    }
                    className="w-full rounded-2xl"
                  />
                </div>
              ) : (
                <div
                  className={`flex items-center gap-3 rounded-2xl border p-4 ${theme.subtle}`}
                >
                  <Video
                    size={19}
                    className={theme.muted}
                  />

                  <p className={`text-sm ${theme.muted}`}>
                    No area video uploaded.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className={`mb-3 font-bold ${theme.heading}`}>
              Incident Description
            </h3>

            <div
              className={`rounded-2xl border p-5 ${theme.subtle}`}
            >
              <p className={`text-sm leading-6 ${theme.text}`}>
                {incident.description}
              </p>
            </div>
          </div>

          {/* Resources */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className={`font-bold ${theme.heading}`}>
                Response Resources
              </h3>

              {assigned && (
                <Badge type="verified" isLight={isLight}>
                  Resource Assigned
                </Badge>
              )}
            </div>

            <div className="space-y-3">
              {resources
                .filter(
                  (resource) =>
                    resource.city === incident.city
                )
                .slice(0, 3)
                .map((resource) => (
                  <div
                    key={resource.id}
                    className={`flex items-center justify-between rounded-2xl border p-4 ${theme.card}`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                          isLight
                            ? "bg-blue-50 text-blue-600"
                            : "bg-blue-500/10 text-blue-400"
                        }`}
                      >
                        <Truck size={18} />
                      </div>

                      <div>
                        <p
                          className={`font-semibold ${theme.heading}`}
                        >
                          {resource.type}
                        </p>

                        <p className={`text-xs ${theme.muted}`}>
                          {resource.quantity} available
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => setAssigned(true)}
                      className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                    >
                      Assign
                    </button>
                  </div>
                ))}
            </div>
          </div>

          {/* The real thing. The button above set a local boolean: it looked
              like a decision and changed nothing. This commits a named unit,
              records who decided, and messages every reporter. */}
          <OperatorActions
            incident={incident}
            officer={officer}
            theme={theme}
            onDone={onChanged}
          />
        </div>
      </aside>
    </>
  );
}

function DetailBox({
  label,
  value,
  icon: Icon,
  theme,
}) {
  return (
    <div className={`rounded-2xl border p-4 ${theme.card}`}>
      <Icon size={18} className={theme.muted} />

      <p className={`mt-3 text-xs ${theme.muted}`}>
        {label}
      </p>

      <p className={`mt-1 font-bold ${theme.heading}`}>
        {value}
      </p>
    </div>
  );
}

function ThemeToggle({ isLight, onToggle, theme }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      title={isLight ? "Switch to dark mode" : "Switch to light mode"}
      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition ${theme.button}`}
    >
      {isLight ? <Moon size={16} /> : <Sun size={16} />}
      {isLight ? "Dark" : "Light"}
    </button>
  );
}

function LoginLoadingPage({ theme, role }) {
  return (
    <div className={`login-shell flex min-h-screen items-center justify-center p-6 ${theme.app}`}>
      <div className={`login-card w-full max-w-md rounded-3xl border p-8 text-center ${theme.card}`}>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-600 text-white shadow-lg shadow-red-600/20">
          <ShieldAlert size={28} />
        </div>
        <p className={`mt-6 text-sm font-semibold uppercase tracking-[0.2em] ${theme.muted}`}>
          Aapda_AI
        </p>
        <h1 className={`mt-3 text-2xl font-bold ${theme.heading}`}>
          Preparing your dashboard
        </h1>
        <p className={`mt-2 text-sm ${theme.muted}`}>
          Loading your {role === "customer" ? "customer" : "emergency"} workspace...
        </p>
        <div className={`mx-auto mt-7 h-1.5 max-w-xs overflow-hidden rounded-full ${theme.subtle}`}>
          <div className="login-loading-bar h-full rounded-full bg-red-600" />
        </div>
      </div>
    </div>
  );
}

function WelcomePage({ theme, isLight, onToggleTheme, onContinue }) {
  return (
    <div className={`login-shell relative flex min-h-screen items-center justify-center p-4 sm:p-6 ${theme.app}`}>
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle isLight={isLight} onToggle={onToggleTheme} theme={theme} />
      </div>

      <div className={`login-card w-full max-w-4xl rounded-3xl border p-6 shadow-sm sm:p-10 ${theme.card}`}>
        <div className="flex items-center justify-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-600 text-white shadow-lg shadow-red-600/20">
            <ShieldAlert size={28} />
          </div>
        </div>

        <div className="mt-8 text-center">
          <p className={`text-sm font-semibold uppercase tracking-[0.2em] ${theme.muted}`}>
            Aapda_AI
          </p>

          <h1 className={`mt-4 text-3xl font-black sm:text-5xl ${theme.heading}`}>
            Aapda_AI
          </h1>

          <p className={`mt-5 text-base sm:text-xl ${theme.text}`}>
            Disaster Management and Resource Provide System
          </p>
        </div>

        <div className="mt-10 flex justify-center">
          <button
            onClick={onContinue}
            className="inline-flex items-center justify-center rounded-xl bg-red-600 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-red-600/20 transition hover:bg-red-700"
          >
            Go to Login Page
          </button>
        </div>
      </div>
    </div>
  );
}

function LoginSelectionPage({ theme, isLight, onToggleTheme, onSelect }) {
  return (
    <div className={`login-shell login-selection-shell relative flex min-h-screen items-center justify-center p-4 sm:p-6 ${theme.app}`}>
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle isLight={isLight} onToggle={onToggleTheme} theme={theme} />
      </div>

      <div className="login-card w-full max-w-4xl">
        <div className="mb-8 text-center">
          <p className={`text-sm font-semibold uppercase tracking-[0.2em] ${theme.muted}`}>
            Access Portal
          </p>
          <h1 className={`mt-3 text-3xl font-bold ${theme.heading}`}>
            Login Selection
          </h1>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <button
            onClick={() => onSelect("management")}
            className={`rounded-2xl border p-6 text-left shadow-sm transition hover:-translate-y-0.5 ${theme.card}`}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-600 text-white">
              <ShieldAlert size={22} />
            </div>
            <h2 className={`mt-5 text-2xl font-bold ${theme.heading}`}>
              Management Member
            </h2>
            <p className={`mt-3 text-sm leading-6 ${theme.muted}`}>
              Access incident operations, resource allocation, and control room tools.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white">
              Login as Management Member
            </div>
          </button>

          <button
            onClick={() => onSelect("customer")}
            className={`rounded-2xl border p-6 text-left shadow-sm transition hover:-translate-y-0.5 ${theme.card}`}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-600 text-white">
              <User size={22} />
            </div>
            <h2 className={`mt-5 text-2xl font-bold ${theme.heading}`}>
              Customer
            </h2>
            <p className={`mt-3 text-sm leading-6 ${theme.muted}`}>
              View disaster information and submit requests for your area in Bhubaneswar or Cuttack.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white">
              Login as Customer
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

function ManagementLoginPage({ theme, isLight, onToggleTheme, onBack, onLogin }) {
  const [memberName, setMemberName] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!memberName.trim() || !employeeId.trim()) {
      setError("Member Name and Employee ID are required.");
      return;
    }

    setError("");
    onLogin(memberName.trim(), employeeId.trim());
  };

  return (
    <div className={`login-shell login-selection-shell relative flex min-h-screen items-center justify-center p-4 sm:p-6 ${theme.app}`}>
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle isLight={isLight} onToggle={onToggleTheme} theme={theme} />
      </div>

      <div className={`login-card w-full max-w-lg rounded-3xl border p-6 shadow-sm sm:p-8 ${theme.card}`}>
        <div className="mb-6 flex items-center justify-between gap-3">
          <div>
            <p className={`text-sm font-semibold uppercase tracking-[0.2em] ${theme.muted}`}>
              Management Access
            </p>
            <h1 className={`mt-2 text-3xl font-bold ${theme.heading}`}>
              Member Login
            </h1>
          </div>

          <button
            onClick={onBack}
            className={`rounded-xl border p-2.5 transition ${theme.button}`}
            type="button"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className={`mb-2 block text-sm font-semibold ${theme.heading}`}>
              Member Name
            </label>
            <input
              type="text"
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              className={`w-full rounded-xl border px-4 py-3 outline-none transition ${theme.input}`}
              placeholder="Enter member name"
            />
          </div>

          <div>
            <label className={`mb-2 block text-sm font-semibold ${theme.heading}`}>
              Member Employee ID
            </label>
            <input
              type="text"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className={`w-full rounded-xl border px-4 py-3 outline-none transition ${theme.input}`}
              placeholder="Enter employee ID"
            />
          </div>

          {error && (
            <div className={`rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-500`}>
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-red-600 px-4 py-3 font-semibold text-white transition hover:bg-red-700"
          >
            Login
          </button>
        </form>
      </div>
    </div>
  );
}

function CustomerLoginPage({ theme, isLight, onToggleTheme, onBack, onLogin }) {
  const [customerName, setCustomerName] = useState("");
  const [place, setPlace] = useState("Bhubaneswar");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!customerName.trim() || !place.trim()) {
      setError("Customer Name and Place are required.");
      return;
    }

    setError("");
    onLogin(customerName.trim(), place);
  };

  return (
    <div className={`login-shell login-selection-shell relative flex min-h-screen items-center justify-center p-4 sm:p-6 ${theme.app}`}>
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle isLight={isLight} onToggle={onToggleTheme} theme={theme} />
      </div>

      <div className={`login-card w-full max-w-lg rounded-3xl border p-6 shadow-sm sm:p-8 ${theme.card}`}>
        <div className="mb-6 flex items-center justify-between gap-3">
          <div>
            <p className={`text-sm font-semibold uppercase tracking-[0.2em] ${theme.muted}`}>
              Customer Access
            </p>
            <h1 className={`mt-2 text-3xl font-bold ${theme.heading}`}>
              Customer Login
            </h1>
          </div>

          <button
            onClick={onBack}
            className={`rounded-xl border p-2.5 transition ${theme.button}`}
            type="button"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className={`mb-2 block text-sm font-semibold ${theme.heading}`}>
              Customer Name
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className={`w-full rounded-xl border px-4 py-3 outline-none transition ${theme.input}`}
              placeholder="Enter your name"
            />
          </div>

          <div>
            <label className={`mb-2 block text-sm font-semibold ${theme.heading}`}>
              Place
            </label>
            <select
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              className={`w-full rounded-xl border px-4 py-3 outline-none transition ${theme.input}`}
            >
              <option value="Bhubaneswar">Bhubaneswar</option>
              <option value="Cuttack">Cuttack</option>
            </select>
          </div>

          {error && (
            <div className={`rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-500`}>
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-red-600 px-4 py-3 font-semibold text-white transition hover:bg-red-700"
          >
            Login
          </button>
        </form>
      </div>
    </div>
  );
}

function CustomerReportForm({
  theme,
  isLight,
  customerName,
  city,
  onCancel,
  onSubmit,
}) {
  const [formData, setFormData] = useState({
    type: "Flood",
    location: "",
    people: "",
    priority: "P2",
    description: "",
    photos: [],
    video: null,
  });
  const [error, setError] = useState("");

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (error) setError("");
  };

  const handlePhotoSelection = (files) => {
    const selected = Array.from(files || []).filter((file) =>
      file.type.startsWith("image/")
    );

    if (!selected.length) {
      setError("Please upload valid image files.");
      return;
    }

    setFormData((prev) => ({
      ...prev,
      photos: [...prev.photos, ...selected],
    }));
    setError("");
  };

  const removePhoto = (index) => {
    setFormData((prev) => ({
      ...prev,
      photos: prev.photos.filter((_, photoIndex) => photoIndex !== index),
    }));
  };

  const handleVideoSelection = (file) => {
    if (!file) {
      setError("Please upload a valid area video.");
      return;
    }

    if (!file.type.startsWith("video/")) {
      setError("Please upload a valid video file.");
      return;
    }

    updateField("video", file);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!customerName?.trim()) {
      setError("Customer name is required.");
      return;
    }

    if (!formData.type) {
      setError("Please select an incident type.");
      return;
    }

    if (!city || !["Bhubaneswar", "Cuttack"].includes(city)) {
      setError("Customer city must be Bhubaneswar or Cuttack.");
      return;
    }

    if (!formData.location.trim()) {
      setError("Exact location is required.");
      return;
    }

    if (!formData.people || Number(formData.people) < 0) {
      setError("Please enter the number of people affected.");
      return;
    }

    if (!formData.priority) {
      setError("Please select a priority.");
      return;
    }

    if (!formData.description.trim()) {
      setError("Please enter a description.");
      return;
    }

    onSubmit({
      type: formData.type,
      location: formData.location.trim(),
      people: Number(formData.people),
      peopleAffected: Number(formData.people),
      priority: formData.priority,
      description: formData.description.trim(),
      photos: formData.photos,
      photo: formData.photos[0] || null,
      video: formData.video || null,
      city,
      reportedBy: customerName.trim(),
      reporterName: customerName.trim(),
    });
  };

  return (
    <div className={`rounded-2xl border p-6 shadow-sm ${theme.card}`}>
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <p className={`text-sm font-semibold uppercase tracking-[0.2em] ${theme.muted}`}>
            Customer Portal
          </p>
          <h2 className={`mt-2 text-2xl font-bold ${theme.heading}`}>
            Report an Incident
          </h2>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className={`rounded-xl border p-2.5 transition ${theme.button}`}
        >
          <X size={18} />
        </button>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-500">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className={`mb-2 block text-sm font-semibold ${theme.heading}`}>
              Reported By
            </label>
            <input
              type="text"
              value={customerName}
              readOnly
              className={`w-full rounded-xl border px-4 py-3 outline-none ${theme.input}`}
            />
          </div>

          <div>
            <label className={`mb-2 block text-sm font-semibold ${theme.heading}`}>
              City
            </label>
            <input
              type="text"
              value={city}
              readOnly
              className={`w-full rounded-xl border px-4 py-3 outline-none ${theme.input}`}
            />
          </div>

          <div>
            <label className={`mb-2 block text-sm font-semibold ${theme.heading}`}>
              Incident Type
            </label>
            <select
              value={formData.type}
              onChange={(e) => updateField("type", e.target.value)}
              className={`w-full rounded-xl border px-4 py-3 outline-none ${theme.input}`}
            >
              <option>Flood</option>
              <option>Waterlogging</option>
              <option>Fire</option>
              <option>Medical Emergency</option>
              <option>Building Damage</option>
              <option>Landslide</option>
              <option>Road Accident</option>
              <option>Other</option>
            </select>
          </div>

          <div>
            <label className={`mb-2 block text-sm font-semibold ${theme.heading}`}>
              Priority
            </label>
            <select
              value={formData.priority}
              onChange={(e) => updateField("priority", e.target.value)}
              className={`w-full rounded-xl border px-4 py-3 outline-none ${theme.input}`}
            >
              <option value="P1">P1 - Critical</option>
              <option value="P2">P2 - High</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className={`mb-2 block text-sm font-semibold ${theme.heading}`}>
              Exact Location
            </label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => updateField("location", e.target.value)}
              placeholder="Near Nayapalli Square, Bhubaneswar"
              className={`w-full rounded-xl border px-4 py-3 outline-none ${theme.input}`}
            />
          </div>

          <div>
            <label className={`mb-2 block text-sm font-semibold ${theme.heading}`}>
              People Affected
            </label>
            <input
              type="number"
              min="0"
              value={formData.people}
              onChange={(e) => updateField("people", e.target.value)}
              placeholder="35"
              className={`w-full rounded-xl border px-4 py-3 outline-none ${theme.input}`}
            />
          </div>

          <div className="md:col-span-2">
            <label className={`mb-2 block text-sm font-semibold ${theme.heading}`}>
              Incident Description
            </label>
            <textarea
              rows={5}
              value={formData.description}
              onChange={(e) => updateField("description", e.target.value)}
              placeholder="Heavy waterlogging has affected the residential area near Nayapalli Square. Several vehicles are stranded."
              className={`w-full resize-none rounded-xl border px-4 py-3 outline-none ${theme.input}`}
            />
          </div>
        </div>

        <div className={`my-7 border-t pt-7 ${theme.border}`}>
          <div className="mb-5">
            <h3 className={`text-lg font-bold ${theme.heading}`}>
              Area Evidence
            </h3>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className={`mb-2 block text-sm font-semibold ${theme.heading}`}>
                Area Photos
              </label>

              <label className={`flex min-h-[170px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-4 text-center transition ${isLight ? "border-slate-200 bg-slate-50 hover:border-red-300 hover:bg-red-50/40" : "border-slate-700 bg-slate-900/60 hover:border-red-500/50 hover:bg-slate-900"}`}>
                <div className={`mb-3 flex h-12 w-12 items-center justify-center rounded-xl ${isLight ? "bg-white text-red-600" : "bg-slate-800 text-red-400"}`}>
                  <ImageIcon size={22} />
                </div>
                <p className={`font-semibold ${theme.heading}`}>
                  {formData.photos.length ? `${formData.photos.length} photo(s) selected` : "Upload photos"}
                </p>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handlePhotoSelection(e.target.files)}
                />
              </label>

              {formData.photos.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {formData.photos.map((photo, index) => (
                    <div key={`${photo.name}-${index}`} className="relative">
                      <img
                        src={URL.createObjectURL(photo)}
                        alt={`Preview ${index + 1}`}
                        className="h-20 w-20 rounded-xl object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removePhoto(index)}
                        className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className={`mb-2 block text-sm font-semibold ${theme.heading}`}>
                Area Video
              </label>

              <label className={`flex min-h-[170px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-4 text-center transition ${isLight ? "border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-blue-50/40" : "border-slate-700 bg-slate-900/60 hover:border-blue-500/50 hover:bg-slate-900"}`}>
                {formData.video ? (
                  <video src={URL.createObjectURL(formData.video)} className="h-28 w-full rounded-xl object-cover" controls />
                ) : (
                  <>
                    <div className={`mb-3 flex h-12 w-12 items-center justify-center rounded-xl ${isLight ? "bg-white text-blue-600" : "bg-slate-800 text-blue-400"}`}>
                      <Video size={22} />
                    </div>
                    <p className={`font-semibold ${theme.heading}`}>Upload video</p>
                  </>
                )}
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => handleVideoSelection(e.target.files?.[0] || null)}
                />
              </label>

              {formData.video && (
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => updateField("video", null)}
                    className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-500"
                  >
                    Remove Video
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} className={`rounded-xl border px-5 py-3 font-semibold transition ${theme.button}`}>
            Cancel
          </button>
          <button type="submit" className="rounded-xl bg-red-600 px-6 py-3 font-semibold text-white hover:bg-red-700">
            Submit Incident
          </button>
        </div>
      </form>
    </div>
  );
}

function CustomerDashboard({
  theme,
  isLight,
  setIsLight,
  session,
  incidents,
  onLogout,
  onAddIncident,
  onReported,
}) {
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [customerReports, setCustomerReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState("");

  const loadReports = useCallback(async () => {
    setReportsLoading(true);
    try {
      const reports = await fetchMyReports({
        reporter: session.reporter || "",
        reportedBy: session.customerName,
      });
      setCustomerReports(reports.map((report) => {
        const reportType = report.needs?.[0] || "Incident Report";
        return {
          id: report.id,
          type: reportType.charAt(0).toUpperCase() + reportType.slice(1),
          city: session.place,
          location: report.place || "Location follow-up pending",
          people: report.people || 0,
          peopleAffected: report.people || 0,
          priority: "P2",
          verification: report.confirmation === "confirmed" ? "Verified" : "Pending",
          status: report.status === "follow_up" ? "Follow-up Needed" : (
            report.status === "responding" ? "Responding" : (
              report.status === "resolved" ? "Resolved" : "Pending"
            )
          ),
          reporterName: report.reported_by || session.customerName,
          reportedBy: report.reported_by || session.customerName,
          description: report.said,
          reportedAt: report.received_at,
          createdAt: report.received_at,
        };
      }));
      setReportsError("");
    } catch (loadError) {
      setReportsError(loadError.message || "Could not refresh reports.");
    } finally {
      setReportsLoading(false);
    }
  }, [session.customerName, session.place, session.reporter]);

  useEffect(() => {
    const initialLoad = setTimeout(loadReports, 0);
    return () => clearTimeout(initialLoad);
  }, [loadReports]);

  const cityIncidents = useMemo(
    () =>
      incidents.filter(
        (incident) => incident.city === session.place
      ),
    [incidents, session.place]
  );

  const myReports = useMemo(() => {
    const combined = [
      ...customerReports,
      ...incidents.filter(
        (incident) =>
          (incident.reportedBy === session.customerName || incident.reporterName === session.customerName) &&
          incident.city === session.place
      ),
    ];
    const seen = new Set();
    return combined
      .filter((incident) => {
        const key = String(incident.id);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort(
        (a, b) => new Date(b.reportedAt || b.createdAt || b.reportTime || 0) - new Date(a.reportedAt || a.createdAt || a.reportTime || 0)
      );
  }, [customerReports, incidents, session.customerName, session.place]);

  const dashboardStats = useMemo(() => {
    const active = cityIncidents.filter(
      (incident) => incident.status === "Pending" || incident.status === "Active"
    ).length;

    const responding = cityIncidents.filter(
      (incident) => incident.status === "Responding"
    ).length;

    const resolved = cityIncidents.filter(
      (incident) => incident.status === "Resolved"
    ).length;

    return { active, responding, resolved };
  }, [cityIncidents]);

  const recentIncidents = useMemo(
    () =>
      [...cityIncidents]
        .sort(
          (a, b) => new Date(b.reportedAt || b.createdAt || b.reportTime || 0) - new Date(a.reportedAt || a.createdAt || a.reportTime || 0)
        )
        .slice(0, 3),
    [cityIncidents]
  );

  /* THIS USED TO VANISH.
   * It built an incident in local state and never told the server, so ten
   * seconds later the next poll replaced it with the truth and the report
   * disappeared. A citizen filing a report and watching it evaporate is the
   * worst failure this app can have.
   *
   * Now it goes to the backend, through the same pipeline as WhatsApp, and
   * comes back on the next poll as a real scored incident. */
  const handleSubmit = async ({
    type, location, people, peopleAffected, priority, description,
    photos, video, city, reportedBy, reporterName,
  }) => {
    const headcount = Number(people) || Number(peopleAffected) || 0;

    /* The backend reads free text, so give it a sentence rather than fields.
     * Same parser that handles "we are 200 people stuck at the school". */
    const text = [
      type ? `${type} reported` : "Incident reported",
      location ? ` at ${location}` : "",
      city ? `, ${city}` : "",
      headcount ? `. ${headcount} people affected` : "",
      description ? `. ${description}` : "",
    ].join("");

    /* Ask the browser where they are. Declining is fine - the report still
     * files, it just needs a human to place it. */
    const position = await getPosition();

    const images = (
      await Promise.all(
        (Array.isArray(photos) ? photos.slice(0, 3) : []).map((f) =>
          fileToDataUrl(f)
        )
      )
    ).filter(Boolean);

    try {
      await submitReport({
        text,
        lat: position?.lat,
        lng: position?.lng,
        place: location || city || "",
        photos: images,
        source: "web",
        reportedBy: reporterName || reportedBy || "",
      });
      onReported?.();          // pull the real incident straight back
      await loadReports();     // also include reports that need follow-up
    } catch (err) {
      console.error("report failed", err);
      alert(
        "We didn't get a confirmation back. Your report may still have gone " +
          "through — check My Reports before sending it again.\n\n" +
          "If it's urgent, message +1 555 663-4460 on WhatsApp, or call 112."
      );
      return;
    }

    setActiveTab("My Reports");
    setSelectedIncident(null);
  };

  const renderDashboardPage = () => (
    <div className="space-y-6">
      <div>
        <p className={`text-sm ${theme.muted}`}>Good Morning, {session.customerName} 👋</p>
        <h1 className={`mt-2 text-2xl font-bold ${theme.heading}`}>
          {session.place}
        </h1>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          title="Active Reports"
          value={dashboardStats.active}
          icon={AlertTriangle}
          description="Current city incidents"
          theme={theme}
          isLight={isLight}
          type="red"
        />

        <StatCard
          title="Responding"
          value={dashboardStats.responding}
          icon={Clock}
          description="Response underway"
          theme={theme}
          isLight={isLight}
          type="blue"
        />

        <StatCard
          title="Resolved Reports"
          value={dashboardStats.resolved}
          icon={CheckCircle}
          description="Recovered cases"
          theme={theme}
          isLight={isLight}
          type="green"
        />
      </div>

      <div className={`rounded-2xl border p-5 shadow-sm ${theme.card}`}>
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-600 text-white">
            <ShieldAlert size={20} />
          </div>

          <div>
            <h2 className={`text-xl font-bold ${theme.heading}`}>🚨 REPORT AN INCIDENT</h2>
            <p className={`text-sm ${theme.muted}`}>See something? Report it quickly.</p>
          </div>
        </div>

        <button
          onClick={() => setActiveTab("Report Incident")}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
        >
          <Plus size={16} />
          Report Incident
        </button>
      </div>

      <div className={`rounded-2xl border p-5 shadow-sm ${theme.card}`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className={`text-lg font-bold ${theme.heading}`}>Recent Incidents Near You</h2>
        </div>

        <div className="space-y-3">
          {recentIncidents.length === 0 ? (
            <div className={`rounded-xl border p-4 ${theme.subtle}`}>
              <p className={`text-sm ${theme.muted}`}>No recent incidents in your city.</p>
            </div>
          ) : (
            recentIncidents.map((incident) => (
              <button
                key={incident.id}
                type="button"
                onClick={() => setSelectedIncident(incident)}
                className={`w-full rounded-xl border p-4 text-left transition ${theme.card}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className={`font-semibold ${theme.heading}`}>{incident.type}</p>
                    <p className={`text-sm ${theme.muted}`}>{incident.location}</p>
                  </div>

                  <Badge
                    type={incident.status.toLowerCase()}
                    isLight={isLight}
                  >
                    {incident.status}
                  </Badge>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );

  const renderMyReportsPage = () => (
    <div className="space-y-6">
      <div>
        <p className={`text-sm ${theme.muted}`}>Your reports</p>
        <h1 className={`mt-1 text-2xl font-bold ${theme.heading}`}>My Reports</h1>
      </div>

      <div className="space-y-3">
        {reportsLoading && myReports.length === 0 ? (
          <div className={`rounded-2xl border p-8 text-center ${theme.card}`}>
            <p className={`text-sm ${theme.muted}`}>Loading your reports...</p>
          </div>
        ) : myReports.length === 0 ? (
          <div className={`empty-state rounded-2xl border p-8 text-center ${theme.card}`}>
            <ClipboardList size={34} className={`mx-auto ${theme.muted}`} />
            <h2 className={`mt-4 text-lg font-bold ${theme.heading}`}>No Reports Yet</h2>
            <p className={`mt-2 text-sm ${theme.muted}`}>You have not reported any incidents yet.</p>
            <button
              type="button"
              onClick={() => setActiveTab("Report Incident")}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
            >
              <Plus size={16} />
              Report an Incident
            </button>
          </div>
        ) : (
          myReports.map((incident) => (
            <button
              key={incident.id}
              type="button"
              onClick={() => setSelectedIncident(incident)}
              className={`w-full rounded-2xl border p-4 text-left transition ${theme.card}`}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className={`text-lg font-bold ${theme.heading}`}>{incident.type}</p>
                  <p className={`text-sm ${theme.muted}`}>{incident.location}</p>
                </div>
                <Badge
                  type={incident.priority.toLowerCase()}
                  isLight={isLight}
                >
                  {incident.priority}
                </Badge>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <span className={`text-xs ${theme.muted}`}>
                  {new Date(incident.reportedAt || incident.createdAt || incident.reportTime).toLocaleString()}
                </span>
                <Badge
                  type={incident.status.toLowerCase()}
                  isLight={isLight}
                >
                  {incident.status}
                </Badge>
              </div>
            </button>
          ))
        )}
        {reportsError && myReports.length > 0 && (
          <p className={`text-xs ${theme.muted}`}>Latest report status could not be refreshed.</p>
        )}
      </div>
    </div>
  );

  const renderHelpPage = () => (
    <div className="space-y-6">
      <div>
        <p className={`text-sm ${theme.muted}`}>Support</p>
        <h1 className={`mt-1 text-2xl font-bold ${theme.heading}`}>Help / Emergency Information</h1>
      </div>

      <div className="grid gap-4">
        <div className={`rounded-2xl border p-5 ${theme.card}`}>
          <h2 className={`text-lg font-bold ${theme.heading}`}>How to Report an Incident</h2>
          <p className={`mt-2 text-sm leading-6 ${theme.muted}`}>
            Select Report Incident, provide the exact location, number of people affected, and upload clear photos and video evidence.
          </p>
        </div>

        <div className={`rounded-2xl border p-5 ${theme.card}`}>
          <h2 className={`text-lg font-bold ${theme.heading}`}>What Information to Provide</h2>
          <p className={`mt-2 text-sm leading-6 ${theme.muted}`}>
            Include the incident type, location, affected people count, priority, and a short description describing the danger.
          </p>
        </div>

        <div className={`rounded-2xl border p-5 ${theme.card}`}>
          <h2 className={`text-lg font-bold ${theme.heading}`}>How to Upload Photos / Video</h2>
          <p className={`mt-2 text-sm leading-6 ${theme.muted}`}>
            Use the upload controls to attach multiple area photos and one video. Remove or replace files before submitting if needed.
          </p>
        </div>

        <div className={`rounded-2xl border p-5 ${theme.card}`}>
          <h2 className={`text-lg font-bold ${theme.heading}`}>Basic Safety Guidance</h2>
          <p className={`mt-2 text-sm leading-6 ${theme.muted}`}>
            Stay away from flooded or damaged areas, avoid unstable structures, and call emergency services if immediate danger is present.
          </p>
        </div>
      </div>
    </div>
  );

  const customerNav = [
    "Dashboard",
    "My Reports",
    "Report Incident",
    "Help",
  ];

  return (
    <div className={`min-h-screen transition-colors duration-200 ${theme.app}`}>
      <aside className={`fixed inset-y-0 left-0 z-30 hidden w-64 border-r lg:flex lg:flex-col ${theme.sidebar}`}>
        <div className={`border-b px-6 py-5 ${theme.border}`}>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-white shadow-lg shadow-red-600/20">
              <ShieldAlert size={22} />
            </div>

            <div>
              <h1 className={`font-bold ${theme.heading}`}>Aapda_AI</h1>
              <p className={`text-[11px] ${theme.muted}`}>Customer Portal</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {customerNav.map((item) => {
            const active = activeTab === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setActiveTab(item);
                  setSelectedIncident(null);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  active
                    ? "bg-red-600 text-white shadow-lg shadow-red-600/20"
                    : `${theme.text} ${theme.navHover}`
                }`}
              >
                {item === "Dashboard" && <LayoutDashboard size={18} />}
                {item === "My Reports" && <FileText size={18} />}
                {item === "Report Incident" && <Plus size={18} />}
                {item === "Help" && <Activity size={18} />}
                {item}
              </button>
            );
          })}
        </nav>

        <div className={`border-t p-4 ${theme.border}`}>
          <div className={`rounded-2xl border p-4 ${theme.subtle} ${theme.border}`}>
            <p className={`text-sm font-semibold ${theme.heading}`}>{session.customerName}</p>
            <p className={`mt-1 text-xs ${theme.muted}`}>📍 {session.place}</p>
          </div>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className={`sticky top-0 z-20 border-b backdrop-blur-xl ${theme.navbar}`}>
          <div className="flex h-16 items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-600 text-white">
                <ShieldAlert size={19} />
              </div>
              <span className={`font-bold ${theme.heading}`}>Aapda_AI</span>
            </div>

            <div className="hidden items-center gap-3 lg:flex">
              <div className={`flex items-center gap-2 rounded-full border px-3 py-1.5 ${theme.border}`}>
                <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                <span className={`text-xs font-semibold ${theme.text}`}>Emergency Mode</span>
              </div>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={() => setIsLight((prev) => !prev)}
                title={isLight ? "Switch to dark mode" : "Switch to light mode"}
                className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${theme.button}`}
              >
                {isLight ? <Moon size={19} /> : <Sun size={19} />}
              </button>

              <div className={`hidden items-center gap-3 border-l pl-4 sm:flex ${theme.border}`}>
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-white">
                  <User size={17} />
                </div>
                <div>
                  <p className={`text-sm font-semibold ${theme.heading}`}>{session.customerName}</p>
                  <p className={`text-[11px] ${theme.muted}`}>
                    {session.place}
                  </p>
                </div>
              </div>

              <button
                onClick={onLogout}
                className="rounded-xl border border-red-600 bg-red-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8">
          {activeTab === "Dashboard" && renderDashboardPage()}
          {activeTab === "My Reports" && renderMyReportsPage()}
          {activeTab === "Report Incident" && (
            <CustomerReportForm
              theme={theme}
              isLight={isLight}
              customerName={session.customerName}
              city={session.place}
              onCancel={() => setActiveTab("Dashboard")}
              onSubmit={handleSubmit}
            />
          )}
          {activeTab === "Help" && renderHelpPage()}
        </main>
      </div>

      {selectedIncident && (
        <aside className={`fixed right-0 top-0 z-50 h-full w-full max-w-xl overflow-y-auto border-l shadow-2xl ${isLight ? "border-slate-200 bg-white" : "border-slate-800 bg-slate-950"}`}>
          <div className={`sticky top-0 z-10 flex items-center justify-between border-b px-6 py-5 backdrop-blur ${isLight ? "border-slate-200 bg-white/95" : "border-slate-800 bg-slate-950/95"}`}>
            <div>
              <p className={`text-xs uppercase tracking-wide ${theme.muted}`}>Incident #{selectedIncident.id}</p>
              <h2 className={`mt-1 text-xl font-bold ${theme.heading}`}>{selectedIncident.type}</h2>
            </div>
            <button onClick={() => setSelectedIncident(null)} className={`rounded-xl border p-2 transition ${theme.button}`}>
              <X size={19} />
            </button>
          </div>

          <div className="space-y-6 p-6">
            <div className="flex flex-wrap gap-2">
              <Badge type={selectedIncident.priority.toLowerCase()} isLight={isLight}>{selectedIncident.priority}</Badge>
              <Badge type={selectedIncident.status.toLowerCase()} isLight={isLight}>{selectedIncident.status}</Badge>
            </div>

            <div className={`rounded-2xl border p-5 ${theme.subtle}`}>
              <div className="flex items-start gap-3">
                <MapPin size={20} className="mt-0.5 text-red-500" />
                <div>
                  <p className={`text-xs ${theme.muted}`}>Location</p>
                  <p className={`mt-1 font-semibold ${theme.heading}`}>{selectedIncident.location}</p>
                  <p className={`mt-1 text-sm ${theme.muted}`}>{selectedIncident.city}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <DetailBox label="People Affected" value={selectedIncident.peopleAffected || selectedIncident.people || 0} icon={Users} theme={theme} />
              <DetailBox label="Priority" value={selectedIncident.priority} icon={AlertTriangle} theme={theme} />
            </div>

            <div>
              <h3 className={`mb-3 font-bold ${theme.heading}`}>Reported By</h3>
              <div className={`rounded-2xl border p-5 ${theme.card}`}>
                <div className="flex items-center gap-3">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-full ${isLight ? "bg-slate-100 text-slate-600" : "bg-slate-800 text-slate-300"}`}>
                    <User size={20} />
                  </div>
                  <div>
                    <p className={`text-xs ${theme.muted}`}>Customer</p>
                    <p className={`font-semibold ${theme.heading}`}>{selectedIncident.reportedBy || selectedIncident.reporterName || "Anonymous"}</p>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className={`mb-3 font-bold ${theme.heading}`}>Evidence</h3>
              <div className="space-y-4">
                {selectedIncident.photos?.length ? (
                  <div className="space-y-3">
                    {selectedIncident.photos.map((photo, index) => (
                      <img
                        key={`${photo.name || index}-${index}`}
                        src={photo.url || photo}
                        alt={`Incident ${index + 1}`}
                        className="h-64 w-full rounded-2xl object-cover"
                      />
                    ))}
                  </div>
                ) : selectedIncident.photo ? (
                  <img src={selectedIncident.photo} alt="Incident" className="h-64 w-full rounded-2xl object-cover" />
                ) : (
                  <div className={`rounded-2xl border p-4 ${theme.subtle}`}>
                    <p className={`text-sm ${theme.muted}`}>No photos uploaded.</p>
                  </div>
                )}

                {selectedIncident.video ? (
                  <video controls src={selectedIncident.video} className="w-full rounded-2xl" />
                ) : (
                  <div className={`rounded-2xl border p-4 ${theme.subtle}`}>
                    <p className={`text-sm ${theme.muted}`}>No video uploaded.</p>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 className={`mb-3 font-bold ${theme.heading}`}>Description</h3>
              <div className={`rounded-2xl border p-5 ${theme.subtle}`}>
                <p className={`text-sm leading-6 ${theme.text}`}>{selectedIncident.description}</p>
              </div>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}

/* =========================================================
   APP
========================================================= */

export default function App() {
  /* Live incidents from the backend, polled every 10 seconds.
   * `initialIncidents` is no longer the data - it's the fallback when the API
   * is unreachable, so the dashboard never goes blank on venue wifi.
   * `source` is "live" or "demo"; show it, so nobody presents one as the other. */
  const { incidents, setIncidents, source, refresh } =
    useIncidents(initialIncidents);

  const [activePage, setActivePage] =
    useState("Triage");

  const [isLight, setIsLight] = useState(() => {
    try {
      const savedTheme = localStorage.getItem("aapda_ai_theme");
      return savedTheme === "light";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        "aapda_ai_theme",
        isLight ? "light" : "dark"
      );
    } catch {
      // Ignore localStorage failures in restricted environments.
    }
  }, [isLight]);

  const [selectedIncident, setSelectedIncident] =
    useState(null);

  const [showReportForm, setShowReportForm] =
    useState(false);

  const [currentView, setCurrentView] = useState("welcome");

  const [session, setSession] = useState(null);
  const [loginLoadingRole, setLoginLoadingRole] = useState(null);

  const theme = isLight
    ? {
        app: "bg-[#f4f7fb] text-slate-900",
        sidebar: "bg-white border-slate-200",
        navbar: "bg-white/95 border-slate-200",
        card: "bg-white border-slate-200",
        panel: "bg-white border-slate-200",
        subtle: "bg-slate-50",
        heading: "text-slate-950",
        text: "text-slate-700",
        muted: "text-slate-500",
        border: "border-slate-200",
        row: "hover:bg-slate-50 border-slate-100",
        tableHeader: "bg-slate-50 text-slate-500",
        input:
          "bg-white border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-red-400 focus:ring-2 focus:ring-red-100",
        button:
          "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
        progressBg: "bg-slate-200",
        navHover: "hover:bg-slate-50",
      }
    : {
        app: "bg-slate-950 text-white",
        sidebar: "bg-slate-950 border-slate-800",
        navbar: "bg-slate-950/95 border-slate-800",
        card: "bg-slate-900 border-slate-800",
        panel: "bg-slate-900 border-slate-800",
        subtle: "bg-slate-800/50",
        heading: "text-white",
        text: "text-slate-300",
        muted: "text-slate-400",
        border: "border-slate-800",
        row: "hover:bg-slate-800/50 border-slate-800",
        tableHeader: "bg-slate-950 text-slate-400",
        input:
          "bg-slate-900 border-slate-800 text-white placeholder:text-slate-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/10",
        button:
          "border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800",
        progressBg: "bg-slate-800",
        navHover: "hover:bg-slate-900",
      };

  const handleNavigation = (page) => {
    setActivePage(page);
    setShowReportForm(false);
  };

  const handleManagementLogin = (memberName, employeeId) => {
    const nextSession = {
      type: "management",
      memberName,
      employeeId,
    };

    localStorage.setItem("aapda_ai_session", JSON.stringify(nextSession));
    setSession(nextSession);
    setLoginLoadingRole("management");
    setCurrentView("loginLoading");
    setTimeout(() => setCurrentView("managementDashboard"), 1200);
  };

  const handleCustomerLogin = (customerName, place) => {
    let reporter = "";
    try {
      reporter = localStorage.getItem(`aapda_ai_reporter_${customerName}`) || "";
    } catch {
      // Continue without the optional reporter token.
    }
    const nextSession = {
      type: "customer",
      customerName,
      place,
      reporter,
    };

    localStorage.setItem("aapda_ai_session", JSON.stringify(nextSession));
    setSession(nextSession);
    setLoginLoadingRole("customer");
    setCurrentView("loginLoading");
    setTimeout(() => setCurrentView("customerDashboard"), 1200);
  };

  const handleAddIncident = (newIncident) => {
    setIncidents((prev) => [newIncident, ...prev]);
  };

  const handleLogout = () => {
    localStorage.removeItem("aapda_ai_session");
    setSession(null);
    setSelectedIncident(null);
    setShowReportForm(false);
    setCurrentView("loginSelection");
  };

  const renderPage = () => {
    if (showReportForm) {
      return (
        <ReportIncidentPage
          theme={theme}
          isLight={isLight}
          onBack={() => setShowReportForm(false)}
          onReported={refresh}
          onSubmitted={() => {
            setTimeout(() => {
              setShowReportForm(false);
              setActivePage("Triage");
            }, 500);
          }}
        />
      );
    }

    switch (activePage) {
      case "Triage":
        return (
          <TriageQueue
            incidents={incidents}
            theme={theme}
            source={source}
            onOpen={setSelectedIncident}
          />
        );

      case "Dashboard":
        return (
          <DashboardPage
            theme={theme}
            isLight={isLight}
            incidents={incidents}
            onIncidentClick={setSelectedIncident}
            onNavigate={handleNavigation}
          />
        );

      case "Incidents":
        return (
          <IncidentsPage
            theme={theme}
            isLight={isLight}
            incidents={incidents}
            onIncidentClick={setSelectedIncident}
            onReportIncident={() =>
              setShowReportForm(true)
            }
          />
        );

      case "Live Map":
        return (
          <LiveMapPage
            theme={theme}
            isLight={isLight}
            incidents={incidents}
            onOpen={setSelectedIncident}
          />
        );

      case "Resources":
        return (
          <ResourcesPage
            theme={theme}
            isLight={isLight}
          />
        );

      case "Reports":
        return (
          <ReportsPage
            theme={theme}
            isLight={isLight}
            incidents={incidents}
          />
        );

      case "Audit Log":
        return (
          <AuditLogPage
            theme={theme}
            isLight={isLight}
          />
        );

      default:
        return null;
    }
  };

  if (currentView === "welcome") {
    return (
      <WelcomePage
        theme={theme}
        isLight={isLight}
        onToggleTheme={() => setIsLight((prev) => !prev)}
        onContinue={() => setCurrentView("loginSelection")}
      />
    );
  }

  if (currentView === "loginLoading") {
    return (
      <LoginLoadingPage
        theme={theme}
        role={loginLoadingRole}
      />
    );
  }

  if (currentView === "loginSelection") {
    return (
      <LoginSelectionPage
        theme={theme}
        isLight={isLight}
        onToggleTheme={() => setIsLight((prev) => !prev)}
        onSelect={(type) => {
          if (type === "management") {
            setCurrentView("managementLogin");
          } else {
            setCurrentView("customerLogin");
          }
        }}
      />
    );
  }

  if (currentView === "managementLogin") {
    return (
      <ManagementLoginPage
        theme={theme}
        isLight={isLight}
        onToggleTheme={() => setIsLight((prev) => !prev)}
        onBack={() => setCurrentView("loginSelection")}
        onLogin={handleManagementLogin}
      />
    );
  }

  if (currentView === "customerLogin") {
    return (
      <CustomerLoginPage
        theme={theme}
        isLight={isLight}
        onToggleTheme={() => setIsLight((prev) => !prev)}
        onBack={() => setCurrentView("loginSelection")}
        onLogin={handleCustomerLogin}
      />
    );
  }

  if (currentView === "customerDashboard") {
    return (
      <CustomerDashboard
        theme={theme}
        isLight={isLight}
        setIsLight={setIsLight}
        session={session}
        incidents={incidents}
        onAddIncident={handleAddIncident}
        onReported={refresh}
        onLogout={handleLogout}
      />
    );
  }

  if (currentView === "managementDashboard") {
    return (
      <div
        className={`min-h-screen transition-colors duration-200 ${theme.app}`}
      >
        <aside
          className={`fixed inset-y-0 left-0 z-30 hidden w-64 border-r lg:flex lg:flex-col ${theme.sidebar}`}
        >
          <div className={`border-b px-6 py-5 ${theme.border}`}>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-white shadow-lg shadow-red-600/20">
                <ShieldAlert size={22} />
              </div>

              <div>
                <h1 className={`font-bold ${theme.heading}`}>
                  Aapda_AI
                </h1>

                <p className={`text-[11px] ${theme.muted}`}>
                  Disaster Response
                </p>
              </div>
            </div>
          </div>

          <nav className="flex-1 space-y-1 p-4">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.name && !showReportForm;

              return (
                <button
                  key={item.name}
                  onClick={() => handleNavigation(item.name)}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    active
                      ? "bg-red-600 text-white shadow-lg shadow-red-600/20"
                      : `${theme.text} ${theme.navHover}`
                  }`}
                >
                  <Icon size={18} />
                  {item.name}
                </button>
              );
            })}
          </nav>

          <div className={`border-t p-4 ${theme.border}`}>
            <div className={`rounded-2xl border p-4 ${theme.subtle} ${theme.border}`}>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
                <span className={`text-xs font-bold uppercase tracking-wide ${theme.heading}`}>
                  Emergency Mode
                </span>
              </div>

              <p className={`mt-2 text-xs leading-5 ${theme.muted}`}>
                Monitoring active disaster situations.
              </p>
            </div>
          </div>
        </aside>

        <div className="lg:pl-64">
          <header className={`sticky top-0 z-20 border-b backdrop-blur-xl ${theme.navbar}`}>
            <div className="flex h-16 items-center justify-between px-4 sm:px-6">
              <div className="flex items-center gap-3 lg:hidden">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-600 text-white">
                  <ShieldAlert size={19} />
                </div>
                <span className={`font-bold ${theme.heading}`}>Aapda_AI</span>
              </div>

              <div className="hidden items-center gap-3 lg:flex">
                <div className={`flex items-center gap-2 rounded-full border px-3 py-1.5 ${theme.border}`}>
                  <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                  <span className={`text-xs font-semibold ${theme.text}`}>Emergency Mode</span>
                </div>
              </div>

              <div className="ml-auto flex items-center gap-2">
                <button
                  onClick={() => setIsLight((prev) => !prev)}
                  title={isLight ? "Switch to dark mode" : "Switch to light mode"}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${theme.button}`}
                >
                  {isLight ? <Moon size={19} /> : <Sun size={19} />}
                </button>

                <button className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition ${theme.button}`}>
                  <Bell size={19} />
                  <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[9px] font-bold text-white">
                    4
                  </span>
                </button>

                <div className={`hidden items-center gap-3 border-l pl-4 sm:flex ${theme.border}`}>
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-white">
                    <User size={17} />
                  </div>

                  <div>
                    <p className={`text-sm font-semibold ${theme.heading}`}>
                      Emergency Officer
                    </p>
                    <p className={`text-[11px] ${theme.muted}`}>
                      Control Room
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  className="rounded-xl border border-red-600 bg-red-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
                >
                  Logout
                </button>
              </div>
            </div>
          </header>

          <main className="p-4 sm:p-6 lg:p-8">
            {renderPage()}
          </main>
        </div>

        {selectedIncident && (
          <IncidentDetailPanel
            incident={selectedIncident}
            theme={theme}
            isLight={isLight}
            onClose={() => setSelectedIncident(null)}
            officer={session?.memberName || "Control Room"}
            onChanged={refresh}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen transition-colors duration-200 ${theme.app}`}
    >
      {/* =====================================================
          SIDEBAR
      ===================================================== */}

      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden w-64 border-r lg:flex lg:flex-col ${theme.sidebar}`}
      >
        <div className={`border-b px-6 py-5 ${theme.border}`}>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-white shadow-lg shadow-red-600/20">
              <ShieldAlert size={22} />
            </div>

            <div>
              <h1 className={`font-bold ${theme.heading}`}>
                Aapda_AI
              </h1>

              <p className={`text-[11px] ${theme.muted}`}>
                Disaster Response
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {navigation.map((item) => {
            const Icon = item.icon;

            const active =
              activePage === item.name &&
              !showReportForm;

            return (
              <button
                key={item.name}
                onClick={() =>
                  handleNavigation(item.name)
                }
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  active
                    ? "bg-red-600 text-white shadow-lg shadow-red-600/20"
                    : `${theme.text} ${theme.navHover}`
                }`}
              >
                <Icon size={18} />
                {item.name}
              </button>
            );
          })}
        </nav>

        <div className={`border-t p-4 ${theme.border}`}>
          <div
            className={`rounded-2xl border p-4 ${theme.subtle} ${theme.border}`}
          >
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />

              <span
                className={`text-xs font-bold uppercase tracking-wide ${theme.heading}`}
              >
                Emergency Mode
              </span>
            </div>

            <p className={`mt-2 text-xs leading-5 ${theme.muted}`}>
              Monitoring active disaster situations.
            </p>
          </div>
        </div>
      </aside>

      {/* =====================================================
          MAIN AREA
      ===================================================== */}

      <div className="lg:pl-64">
        {/* TOP NAVBAR */}

        <header
          className={`sticky top-0 z-20 border-b backdrop-blur-xl ${theme.navbar}`}
        >
          <div className="flex h-16 items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-3 lg:hidden">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-600 text-white">
                <ShieldAlert size={19} />
              </div>

              <span className={`font-bold ${theme.heading}`}>
                Aapda_AI
              </span>
            </div>

            <div className="hidden items-center gap-3 lg:flex">
              <div
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 ${theme.border}`}
              >
                <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />

                <span
                  className={`text-xs font-semibold ${theme.text}`}
                >
                  Emergency Mode
                </span>
              </div>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={() =>
                  setIsLight((prev) => !prev)
                }
                title={
                  isLight
                    ? "Switch to dark mode"
                    : "Switch to light mode"
                }
                className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${theme.button}`}
              >
                {isLight ? (
                  <Moon size={19} />
                ) : (
                  <Sun size={19} />
                )}
              </button>

              <button
                className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition ${theme.button}`}
              >
                <Bell size={19} />

                <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[9px] font-bold text-white">
                  4
                </span>
              </button>

              <div
                className={`hidden items-center gap-3 border-l pl-4 sm:flex ${theme.border}`}
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-white">
                  <User size={17} />
                </div>

                <div>
                  <p
                    className={`text-sm font-semibold ${theme.heading}`}
                  >
                    Emergency Officer
                  </p>

                  <p className={`text-[11px] ${theme.muted}`}>
                    Control Room
                  </p>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="rounded-xl border border-red-600 bg-red-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}

        <main className="p-4 sm:p-6 lg:p-8">
          {renderPage()}
        </main>
      </div>

      {/* INCIDENT DETAIL */}

      {selectedIncident && (
        <IncidentDetailPanel
          incident={selectedIncident}
          theme={theme}
          isLight={isLight}
          onClose={() =>
            setSelectedIncident(null)
          }
          officer={session?.memberName || "Control Room"}
          onChanged={refresh}
        />
      )}
    </div>
  );
}
