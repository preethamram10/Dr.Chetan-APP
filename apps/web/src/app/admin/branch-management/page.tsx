"use client";

import React, { useState, useEffect, useCallback } from "react";
import AdminSidebar from "@/components/AdminSidebar";
import {
  Building2,
  Plus,
  Phone,
  MapPin,
  Clock,
  Image as ImageIcon,
  CheckCircle,
  X,
  Shield,
  Search,
  RefreshCw,
  Trash2,
  Pencil,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import BranchGeoLockFields from "@/components/BranchGeoLockFields";

interface Branch {
  id: string;
  name: string;
  phone: string;
  address: string;
  city: string;
  timings: string;
  photoUrl: string;
  photoName?: string;
  doctorsCount: number;
  isActive?: boolean;
  geoLockEnabled?: boolean;
  latitude?: number;
  longitude?: number;
  allowedRadiusMeters?: number;
  allowedIps?: string[];
}

export default function BranchManagementPage() {
  const router = useRouter();

  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");

  // Modal State for Branch Creation
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newBranchName, setNewBranchName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [openTime, setOpenTime] = useState("09:00");
  const [closeTime, setCloseTime] = useState("20:30");
  const DEFAULT_DAY_SCHEDULES = [
    { day: "Mon", enabled: true, open: "09:00", close: "20:30" },
    { day: "Tue", enabled: true, open: "09:00", close: "20:30" },
    { day: "Wed", enabled: true, open: "09:00", close: "20:30" },
    { day: "Thu", enabled: true, open: "09:00", close: "20:30" },
    { day: "Fri", enabled: true, open: "09:00", close: "20:30" },
    { day: "Sat", enabled: true, open: "09:00", close: "20:30" },
    { day: "Sun", enabled: false, open: "09:00", close: "20:30" },
  ];
  const [daySchedules, setDaySchedules] = useState(DEFAULT_DAY_SCHEDULES);
  const [workingDays, setWorkingDays] = useState("Mon - Sat");
  const [newPhotoName, setNewPhotoName] = useState("");
  const [newPhotoUrl, setNewPhotoUrl] = useState("");

  // Modal State for Branch Editing
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editBranchId, setEditBranchId] = useState("");
  const [editBranchName, setEditBranchName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editOpenTime, setEditOpenTime] = useState("09:00");
  const [editCloseTime, setEditCloseTime] = useState("20:30");
  const [editWorkingDays, setEditWorkingDays] = useState("Mon - Sat");
  const [editPhotoName, setEditPhotoName] = useState("");
  const [editPhotoUrl, setEditPhotoUrl] = useState("");
  const [editIsActive, setEditIsActive] = useState(true);
  const [editGeoLockEnabled, setEditGeoLockEnabled] = useState(false);
  const [editLatitude, setEditLatitude] = useState("");
  const [editLongitude, setEditLongitude] = useState("");
  const [editRadiusMeters, setEditRadiusMeters] = useState("150");
  const [editAllowedIpsText, setEditAllowedIpsText] = useState("");
  const [editSubmitting, setEditSubmitting] = useState(false);

  // Modal State for Delete Confirmation Popup
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [branchToDelete, setBranchToDelete] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Helper to format 24h clock time to 12h display
  const formatTime12h = (time24: string) => {
    if (!time24) return "";
    const [hStr, mStr] = time24.split(":");
    let h = parseInt(hStr, 10);
    const m = mStr || "00";
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12;
    h = h ? h : 12;
    return `${h.toString().padStart(2, "0")}:${m} ${ampm}`;
  };

  const formatDaySchedules = (schedules: typeof DEFAULT_DAY_SCHEDULES) => {
    const active = schedules.filter((s) => s.enabled);
    if (active.length === 0) return "Closed";
    const firstTime = `${formatTime12h(active[0].open)} - ${formatTime12h(active[0].close)}`;
    const allSameTime = active.every(
      (s) => `${formatTime12h(s.open)} - ${formatTime12h(s.close)}` === firstTime
    );
    if (allSameTime) {
      const daysLabel =
        active.length === 7
          ? "Mon - Sun"
          : active.length === 6 && !schedules[6].enabled
          ? "Mon - Sat"
          : active.length === 5 && !schedules[5].enabled && !schedules[6].enabled
          ? "Mon - Fri"
          : active.map((s) => s.day).join(", ");
      return `${firstTime} (${daysLabel})`;
    }
    return active
      .map((s) => `${s.day}: ${formatTime12h(s.open)} - ${formatTime12h(s.close)}`)
      .join(" | ");
  };

  const formattedTimings = formatDaySchedules(daySchedules);
  const editFormattedTimings = `${formatTime12h(editOpenTime)} - ${formatTime12h(
    editCloseTime
  )} (${editWorkingDays})`;

  // Helper to parse timings string back into 24h clock times & days
  const parseTimingsToFields = (timingsStr?: string) => {
    let open = "09:00";
    let close = "20:30";
    let days = "Mon - Sat";
    if (!timingsStr) return { open, close, days };

    const daysMatch = timingsStr.match(/\((.*?)\)/);
    if (daysMatch) {
      days = daysMatch[1].trim();
    }

    const timePart = timingsStr.replace(/\(.*?\)/, "").trim();
    const parts = timePart.split("-").map((s) => s.trim());

    const parse12hTo24h = (raw?: string) => {
      if (!raw) return "";
      const m = raw.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
      if (!m) return "";
      let h = parseInt(m[1], 10);
      const min = m[2];
      const ampm = (m[3] || "").toUpperCase();
      if (ampm === "PM" && h < 12) h += 12;
      if (ampm === "AM" && h === 12) h = 0;
      return `${h.toString().padStart(2, "0")}:${min}`;
    };

    if (parts.length >= 2) {
      const parsedOpen = parse12hTo24h(parts[0]);
      const parsedClose = parse12hTo24h(parts[1]);
      if (parsedOpen) open = parsedOpen;
      if (parsedClose) close = parsedClose;
    }

    return { open, close, days };
  };

  // Fetch Branches from API
  const fetchBranches = useCallback(async (isManual = false) => {
    if (isManual) setIsRefreshing(true);
    try {
      const res = await fetch("/api/branches", {
        headers: { "Cache-Control": "no-cache" },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.data) {
          setBranches(data.data);
          const now = new Date();
          setLastSyncTime(
            now.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })
          );
        }
      }
    } catch (err) {
      console.error("Failed to load branches:", err);
    } finally {
      setLoading(false);
      if (isManual) {
        setTimeout(() => setIsRefreshing(false), 400);
      }
    }
  }, []);

  // Initial fetch + Automatic Background Sync (every 30s when tab is visible)
  useEffect(() => {
    fetchBranches();
    const interval = setInterval(() => {
      if (typeof document === "undefined" || !document.hidden) {
        fetchBranches();
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchBranches]);

  // Create Branch Handler
  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBranchName || !newPhone || !newAddress) {
      alert("Please fill in the Branch Name, Phone Number, and Address.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/branches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newBranchName,
          phone: newPhone,
          address: newAddress,
          city: "Hyderabad",
          timings: formattedTimings,
          photoUrl:
            newPhotoUrl ||
            "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=500&q=80",
          photoName: newPhotoName || "branch_main_photo.jpg",
        }),
      });

      if (res.ok) {
        await fetchBranches();
        setIsModalOpen(false);
        setNewBranchName("");
        setNewPhone("");
        setNewAddress("");
        setOpenTime("09:00");
        setCloseTime("20:30");
        setDaySchedules(DEFAULT_DAY_SCHEDULES);
        setWorkingDays("Mon - Sat");
        setNewPhotoName("");
        setNewPhotoUrl("");
      } else {
        const err = await res.json();
        alert(err.error || "Failed to create branch");
      }
    } catch (err: any) {
      alert("Network error: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Open Edit Branch Modal
  const handleOpenEditModal = (branch: Branch) => {
    setEditBranchId(branch.id);
    setEditBranchName(branch.name);
    setEditPhone(branch.phone);
    setEditAddress(branch.address);
    setEditPhotoName(branch.photoName || "");
    setEditPhotoUrl(branch.photoUrl || "");
    setEditIsActive(branch.isActive !== false);
    setEditGeoLockEnabled(Boolean(branch.geoLockEnabled));
    setEditLatitude(branch.latitude !== undefined ? String(branch.latitude) : "");
    setEditLongitude(branch.longitude !== undefined ? String(branch.longitude) : "");
    setEditRadiusMeters(branch.allowedRadiusMeters !== undefined ? String(branch.allowedRadiusMeters) : "150");
    setEditAllowedIpsText(Array.isArray(branch.allowedIps) ? branch.allowedIps.join(", ") : "");

    const { open, close, days } = parseTimingsToFields(branch.timings);
    setEditOpenTime(open);
    setEditCloseTime(close);
    setEditWorkingDays(days);
    setIsEditModalOpen(true);
  };

  // Update Branch Handler
  const handleUpdateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editBranchName || !editPhone || !editAddress) {
      alert("Please fill in Branch Name, Phone Number, and Address.");
      return;
    }

    setEditSubmitting(true);
    try {
      const res = await fetch("/api/branches", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editBranchId,
          name: editBranchName,
          phone: editPhone,
          address: editAddress,
          city: "Hyderabad",
          timings: editFormattedTimings,
          photoUrl: editPhotoUrl,
          photoName: editPhotoName,
          isActive: editIsActive,
          geoLockEnabled: editGeoLockEnabled,
          ...(editLatitude.trim() ? { latitude: Number(editLatitude.trim()) } : {}),
          ...(editLongitude.trim() ? { longitude: Number(editLongitude.trim()) } : {}),
          allowedRadiusMeters: Number(editRadiusMeters) || 150,
          allowedIps: editAllowedIpsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });

      if (res.ok) {
        await fetchBranches();
        setIsEditModalOpen(false);
      } else {
        const err = await res.json();
        alert(err.error || "Failed to update branch");
      }
    } catch (err: any) {
      alert("Network error: " + err.message);
    } finally {
      setEditSubmitting(false);
    }
  };

  // Open Delete Confirmation Modal
  const handleRequestDelete = (branch: Branch) => {
    setBranchToDelete({ id: branch.id, name: branch.name });
    setIsDeleteModalOpen(true);
  };

  // Confirm Delete Branch Handler
  const handleConfirmDelete = async () => {
    if (!branchToDelete) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/branches?id=${branchToDelete.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await fetchBranches();
        setIsDeleteModalOpen(false);
        setBranchToDelete(null);
      } else {
        const err = await res.json();
        alert(err.error || "Failed to delete branch");
      }
    } catch (err: any) {
      alert("Failed to delete branch: " + err.message);
    } finally {
      setDeleting(false);
    }
  };

  // Filtered branches
  const filteredBranches = branches.filter(
    (b) =>
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.phone.includes(searchQuery)
  );

  return (
    <div className="flex h-screen bg-[#f8fafc] text-slate-800 overflow-hidden font-sans">
      {/* UNIFIED ADMIN SIDEBAR */}
      <AdminSidebar currentPath="/admin/branch-management" />

      {/* RIGHT MAIN VIEWPORT */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-y-auto">
        {/* Top Navbar */}
        <header className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-2">
                <Building2 className="w-6 h-6 text-[#d50f0e]" />
                <h2 className="text-xl font-bold text-slate-900">Branch Management</h2>
                <span className="bg-[#eab308]/20 text-[#d50f0e] font-semibold text-xs px-2.5 py-0.5 rounded-full border border-[#eab308]/40">
                  {branches.length} Locations
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Live multi-device sync • Staff Mobile &amp; Admin Web Portal
              </p>
            </div>

            <div className="flex items-center space-x-3">
              {/* Auto-Sync status & Manual Refresh button */}
              <div className="hidden sm:flex flex-col items-end mr-1 text-right">
                <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  Auto-sync active
                </span>
                {lastSyncTime && (
                  <span className="text-[10px] text-slate-400">Synced: {lastSyncTime}</span>
                )}
              </div>

              <button
                onClick={() => fetchBranches(true)}
                disabled={isRefreshing}
                className={`flex items-center space-x-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-sm transition-all ${
                  isRefreshing ? "opacity-75" : ""
                }`}
                title="Refresh branches data from database"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-[#d50f0e] ${isRefreshing ? "animate-spin" : ""}`}
                />
                <span>{isRefreshing ? "Refreshing..." : "Refresh"}</span>
              </button>

              <button
                onClick={() => setIsModalOpen(true)}
                className="flex items-center space-x-2 bg-[#d50f0e] hover:bg-[#b00c0b] text-white px-4 py-2 rounded-lg text-sm font-semibold shadow transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Branch</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 px-6 py-8 max-w-7xl w-full mx-auto">
          {/* Search & Overview Banner */}
          <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search branch name, phone or address..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#d50f0e]/30 focus:border-[#d50f0e] transition-all shadow-sm"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500 bg-white border border-slate-200 px-3.5 py-2 rounded-xl shadow-sm">
              <Shield className="w-4 h-4 text-[#eab308]" />
              <span>Automatic 5s Background Sync with Staff Mobile App</span>
            </div>
          </div>

          {/* Branches Grid */}
          {loading && branches.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
              <RefreshCw className="w-8 h-8 text-[#d50f0e] animate-spin mb-3" />
              <p className="text-sm">Loading clinic branches...</p>
            </div>
          ) : filteredBranches.length === 0 ? (
            <div className="text-center py-16 bg-white border border-dashed border-slate-200 rounded-2xl p-8">
              <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-700">No branches registered yet</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                {searchQuery
                  ? `No branch matching "${searchQuery}". Try a different keyword.`
                  : "Click 'Add New Branch' above to register your first clinic location."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-12">
              {filteredBranches.map((branch) => (
                <div
                  key={branch.id}
                  className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden hover:shadow-md transition-shadow group flex flex-col justify-between"
                >
                  {/* Branch Info Box */}
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <h3 className="font-bold text-slate-900 text-base leading-snug">
                        {branch.name}
                      </h3>
                      <div
                        className={`shrink-0 font-bold text-[10px] px-2.5 py-1 rounded-full flex items-center space-x-1 ${
                          branch.isActive !== false
                            ? "bg-emerald-500 text-white"
                            : "bg-slate-500 text-white"
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                        <span>{branch.isActive !== false ? "ACTIVE" : "INACTIVE"}</span>
                      </div>
                    </div>

                      <div className="space-y-2 text-xs text-slate-600 mb-4">
                        <div className="flex items-center space-x-2">
                          <Phone className="w-3.5 h-3.5 text-[#d50f0e] shrink-0" />
                          <span className="font-semibold text-slate-800">{branch.phone}</span>
                        </div>
                        <div className="flex items-start space-x-2">
                          <MapPin className="w-3.5 h-3.5 text-[#d50f0e] shrink-0 mt-0.5" />
                          <span className="line-clamp-2">{branch.address}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Clock className="w-3.5 h-3.5 text-[#eab308] shrink-0" />
                          <span className="text-slate-600 font-medium">{branch.timings}</span>
                        </div>
                      </div>

                      <div className="inline-block text-xs bg-[#d50f0e]/10 text-[#d50f0e] font-semibold px-2.5 py-1 rounded-md">
                        {branch.doctorsCount} Doctors Available
                      </div>
                    </div>

                  {/* Card Bottom Actions: Edit Button */}
              <div className="p-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 bg-slate-50/50">
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                    branch.geoLockEnabled
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-slate-100 text-slate-500 border-slate-200"
                  }`}
                >
                  {branch.geoLockEnabled ? `Geo-Lock ON (${branch.allowedRadiusMeters || 150}m)` : "Geo-Lock OFF"}
                </span>
                <button
                  onClick={() => handleOpenEditModal(branch)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-white hover:bg-red-50 text-[#b00c0b] border border-red-200/80 shadow-2xs hover:border-red-300 transition"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Branch</span>
                </button>
              </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* ========================================================================= */}
      {/* ADD BRANCH MODAL                                                          */}
      {/* ========================================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-2 max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-slate-50/50 shrink-0">
              <div className="flex items-center space-x-2">
                <Building2 className="w-5 h-5 text-[#d50f0e]" />
                <h3 className="font-bold text-slate-900">Add New Clinic Branch</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleCreateBranch} className="p-4 space-y-3 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Branch Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newBranchName}
                    onChange={(e) => setNewBranchName(e.target.value)}
                    placeholder="e.g. Dr.Chetan's Homeo - Main Branch"
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#d50f0e]/30 focus:border-[#d50f0e]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="e.g. +91 90301 76176"
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#d50f0e]/30 focus:border-[#d50f0e]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Full Address *
                </label>
                <textarea
                  required
                  rows={2}
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  placeholder="Door/Plot No., Street, Landmark, City & PIN code"
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#d50f0e]/30 focus:border-[#d50f0e]"
                />
              </div>

              {/* Working Hours per Day */}
              <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-[11px] font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#d50f0e]" />
                    <span>Branch Timings (Day-wise) *</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const mon = daySchedules[0];
                        setDaySchedules((prev) =>
                          prev.map((d) => ({ ...d, open: mon.open, close: mon.close }))
                        );
                      }}
                      className="text-[10px] font-semibold text-[#d50f0e] bg-white border border-[#d50f0e]/30 px-2 py-0.5 rounded hover:bg-[#d50f0e]/10 transition-colors"
                    >
                      Copy Mon Time to All
                    </button>
                    <button
                      type="button"
                      onClick={() => setDaySchedules(DEFAULT_DAY_SCHEDULES)}
                      className="text-[10px] text-slate-500 hover:text-[#d50f0e] hover:underline font-semibold"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-slate-200/70 bg-white border border-slate-200/80 rounded-lg px-2.5">
                  {daySchedules.map((item, idx) => (
                    <div key={item.day} className="flex items-center justify-between py-1.5 gap-2">
                      <label className="flex items-center gap-2 cursor-pointer min-w-[64px]">
                        <input
                          type="checkbox"
                          checked={item.enabled}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setDaySchedules((prev) =>
                              prev.map((d, i) => (i === idx ? { ...d, enabled: checked } : d))
                            );
                          }}
                          className="w-3.5 h-3.5 accent-[#d50f0e] rounded cursor-pointer"
                        />
                        <span
                          className={`text-xs font-bold ${
                            item.enabled ? "text-slate-800" : "text-slate-400 line-through"
                          }`}
                        >
                          {item.day}
                        </span>
                      </label>

                      {item.enabled ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="time"
                            required
                            value={item.open}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDaySchedules((prev) =>
                                prev.map((d, i) => (i === idx ? { ...d, open: val } : d))
                              );
                            }}
                            className="px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#d50f0e] cursor-pointer"
                          />
                          <span className="text-[11px] text-slate-400 font-semibold">to</span>
                          <input
                            type="time"
                            required
                            value={item.close}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDaySchedules((prev) =>
                                prev.map((d, i) => (i === idx ? { ...d, close: val } : d))
                              );
                            }}
                            className="px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#d50f0e] cursor-pointer"
                          />
                        </div>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-400 bg-slate-100 px-2.5 py-0.5 rounded">
                          Closed
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end space-x-3 pt-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-1.5 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg text-sm font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center space-x-1.5 px-5 py-1.5 bg-[#d50f0e] hover:bg-[#b00c0b] text-white rounded-lg text-sm font-semibold shadow transition-colors disabled:opacity-60"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>{submitting ? "Saving..." : "Save Branch"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* EDIT BRANCH MODAL                                                         */}
      {/* ========================================================================= */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-8">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-red-50/50">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-red-100 text-[#b00c0b] flex items-center justify-center font-bold">
                  <Pencil className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Edit Clinic Branch</h3>
                  <p className="text-[11px] text-slate-500">Update clinic details, timings and status</p>
                </div>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleUpdateBranch} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Branch Name *
                </label>
                <input
                  type="text"
                  required
                  value={editBranchName}
                  onChange={(e) => setEditBranchName(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#d50f0e]/30 focus:border-[#d50f0e]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#d50f0e]/30 focus:border-[#d50f0e]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Branch Status
                  </label>
                  <select
                    value={editIsActive ? "active" : "inactive"}
                    onChange={(e) => setEditIsActive(e.target.value === "active")}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#d50f0e]/30 focus:border-[#d50f0e] bg-white"
                  >
                    <option value="active">Active (Operational)</option>
                    <option value="inactive">Inactive (Closed)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Full Address *
                </label>
                <textarea
                  required
                  rows={2}
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#d50f0e]/30 focus:border-[#d50f0e]"
                />
              </div>

              {/* Working Hours with Clock Pickers */}
              <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#d50f0e]" />
                    <span>Working Hours (Clock) *</span>
                  </label>
                  <span className="text-[11px] font-bold text-[#b00c0b] bg-white border border-red-300 px-2 py-0.5 rounded-md shadow-xs">
                    {editFormattedTimings}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#d50f0e]" />
                      Opening Time
                    </label>
                    <input
                      type="time"
                      required
                      value={editOpenTime}
                      onChange={(e) => setEditOpenTime(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#d50f0e]/30 focus:border-[#d50f0e] cursor-pointer"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-emerald-600" />
                      Closing Time
                    </label>
                    <input
                      type="time"
                      required
                      value={editCloseTime}
                      onChange={(e) => setEditCloseTime(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#d50f0e]/30 focus:border-[#d50f0e] cursor-pointer"
                    />
                  </div>
                </div>

                {/* Days Selector & Presets */}
                <div className="pt-2 border-t border-slate-200/60 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-slate-500 font-medium">Days:</span>
                    {["Mon - Sat", "Mon - Sun", "Mon - Fri"].map((dayOpt) => (
                      <button
                        key={dayOpt}
                        type="button"
                        onClick={() => setEditWorkingDays(dayOpt)}
                        className={`text-[11px] px-2 py-0.5 rounded font-semibold transition-all ${
                          editWorkingDays === dayOpt
                            ? "bg-[#d50f0e] text-white"
                            : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {dayOpt}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditOpenTime("09:00");
                        setEditCloseTime("20:30");
                        setEditWorkingDays("Mon - Sat");
                      }}
                      className="text-[10px] text-[#d50f0e] hover:underline font-semibold"
                    >
                      Reset (9AM - 8:30PM)
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Photo URL
                </label>
                <input
                  type="url"
                  value={editPhotoUrl}
                  onChange={(e) => setEditPhotoUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#d50f0e]/30 focus:border-[#d50f0e]"
                />
              </div>

              <BranchGeoLockFields
                geoLockEnabled={editGeoLockEnabled}
                onToggleGeoLock={setEditGeoLockEnabled}
                latitude={editLatitude}
                onChangeLatitude={setEditLatitude}
                longitude={editLongitude}
                onChangeLongitude={setEditLongitude}
                allowedRadiusMeters={editRadiusMeters}
                onChangeRadius={setEditRadiusMeters}
                allowedIpsText={editAllowedIpsText}
                onChangeAllowedIpsText={setEditAllowedIpsText}
              />

              {/* Action Buttons */}
              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg text-sm font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="flex items-center space-x-1.5 px-5 py-2 bg-[#d50f0e] hover:bg-[#b00c0b] text-white rounded-lg text-sm font-semibold shadow transition-colors disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{editSubmitting ? "Saving Changes..." : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DELETE CONFIRMATION POPUP / MODAL                                         */}
      {/* ========================================================================= */}
      {isDeleteModalOpen && branchToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Warning Icon & Header */}
            <div className="p-6 text-center">
              <div className="w-14 h-14 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4 shadow-xs">
                <AlertTriangle className="w-7 h-7 text-rose-600" />
              </div>

              <h3 className="text-lg font-extrabold text-slate-900">
                Confirm Branch Deletion
              </h3>

              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Are you sure you want to delete branch:
              </p>

              <div className="my-3 p-3 bg-rose-50 border border-rose-200/80 rounded-xl">
                <div className="font-extrabold text-rose-900 text-sm">
                  {branchToDelete.name}
                </div>
              </div>

              <p className="text-[11px] text-slate-400">
                This action cannot be undone. The clinic location will be removed across Admin and Mobile Staff apps.
              </p>
            </div>

            {/* Modal Actions (OK / Cancel) */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setBranchToDelete(null);
                }}
                disabled={deleting}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="flex items-center gap-1.5 px-5 py-2 text-xs font-extrabold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm hover:shadow transition disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{deleting ? "Deleting..." : "OK, Confirm Delete"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
