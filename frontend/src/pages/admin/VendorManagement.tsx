import React, { useState, useEffect } from 'react';
import { Plus, Search, Check, X, Building2, Phone, Mail, RefreshCw } from 'lucide-react';
import { vendorsApi } from '../../services/api';
import { getStoredVendors, updateVendorStatus, saveVendor, type Vendor } from '../../data/vendorStorage';

interface VendorItem {
  id: string;
  name: string;
  contactPerson?: string;
  contact?: string;
  email?: string;
  address?: string;
  initials: string;
  district: string;
  state?: string;
  businessType?: string;
  rating: number;
  status: 'Approved' | 'Pending' | 'Rejected';
  registeredAt?: string;
}

function mapVendorToItem(v: Vendor): VendorItem {
  const words = (v.name || '').trim().split(/\s+/);
  const initials = words.map(p => p[0]?.toUpperCase() || '').slice(0, 2).join('') || 'SP';
  const rawStatus = v.status || 'Pending';
  return {
    id: v.id,
    name: v.name,
    contactPerson: v.contactPerson,
    contact: v.contact,
    email: v.email,
    address: v.address,
    initials,
    district: v.district || 'Rajasthan',
    state: v.state || 'Rajasthan',
    businessType: v.businessType,
    rating: Number(v.rating) || 5.0,
    status: rawStatus === 'Approved' ? 'Approved' : (rawStatus === 'Rejected' ? 'Rejected' : 'Pending'),
    registeredAt: v.registeredAt,
  };
}

const VendorManagement: React.FC = () => {
  const [vendors, setVendors] = useState<VendorItem[]>(() => {
    return getStoredVendors().map(mapVendorToItem);
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Approved'>('All');
  const [loading, setLoading] = useState(false);

  // Modal State for Manual Add
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newVendorForm, setNewVendorForm] = useState({
    name: '',
    contactPerson: '',
    email: '',
    contact: '',
    address: '',
    district: 'Jaipur',
    state: 'Rajasthan',
    businessType: 'dealer' as 'dealer' | 'distributor' | 'installer' | 'other',
  });

  const refreshVendors = () => {
    const list = getStoredVendors().map(mapVendorToItem);
    setVendors(list);
  };

  const fetchFromBackend = async () => {
    setLoading(true);
    try {
      const res = await vendorsApi.getAll();
      if (res.success && res.data && res.data.length > 0) {
        // Sync with local storage
        res.data.forEach((bv: any) => {
          saveVendor({
            name: bv.name,
            contactPerson: bv.contactPerson || bv.contact_person,
            email: bv.email,
            contact: bv.contact,
            address: bv.address,
            state: bv.state,
            district: bv.district,
            businessType: bv.businessType || bv.business_type || 'dealer',
            status: bv.status,
            rating: bv.rating,
            tags: bv.tags,
          });
        });
        refreshVendors();
      }
    } catch (err: any) {
      console.warn('Backend vendors sync note:', err.message);
      refreshVendors();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshVendors();
    fetchFromBackend();

    const handleUpdate = () => {
      refreshVendors();
    };

    window.addEventListener('sb-vendors-updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);

    return () => {
      window.removeEventListener('sb-vendors-updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const handleApprove = (id: string) => {
    // 1. Update persistent local storage (triggers event so Contact.tsx updates instantly)
    updateVendorStatus(id, 'Approved');
    setVendors(prev => prev.map(v => v.id === id ? { ...v, status: 'Approved' } : v));

    // 2. Sync with MySQL database
    vendorsApi.update(id, { status: 'Approved' })
      .catch((err) => console.warn('Failed to sync vendor approval to DB:', err.message));
  };

  const handleReject = (id: string) => {
    updateVendorStatus(id, 'Rejected');
    setVendors(prev => prev.map(v => v.id === id ? { ...v, status: 'Rejected' } : v));

    vendorsApi.update(id, { status: 'Rejected' })
      .catch((err) => console.warn('Failed to sync vendor rejection to DB:', err.message));
  };

  const handleAddVendorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVendorForm.name || !newVendorForm.contact) return;

    saveVendor({
      name: newVendorForm.name.trim(),
      contactPerson: newVendorForm.contactPerson.trim(),
      email: newVendorForm.email.trim(),
      contact: newVendorForm.contact.trim(),
      address: newVendorForm.address.trim(),
      district: newVendorForm.district.trim(),
      state: newVendorForm.state.trim(),
      businessType: newVendorForm.businessType,
      status: 'Approved',
    });

    try {
      await vendorsApi.create({
        name: newVendorForm.name.trim(),
        contactPerson: newVendorForm.contactPerson.trim(),
        email: newVendorForm.email.trim(),
        contact: newVendorForm.contact.trim(),
        address: newVendorForm.address.trim(),
        district: newVendorForm.district.trim(),
        state: newVendorForm.state.trim(),
        businessType: newVendorForm.businessType,
        status: 'Approved',
      });
    } catch (err: any) {
      console.warn('Vendor add to DB note:', err.message);
    }

    refreshVendors();
    setIsAddModalOpen(false);
    setNewVendorForm({
      name: '',
      contactPerson: '',
      email: '',
      contact: '',
      address: '',
      district: 'Jaipur',
      state: 'Rajasthan',
      businessType: 'dealer',
    });
  };

  const verifiedVendors = vendors.filter(v => v.status === 'Approved');
  const pendingVendors = vendors.filter(v => v.status === 'Pending');

  const filtered = vendors.filter((v) => {
    const matchesSearch =
      v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.district.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (v.contactPerson && v.contactPerson.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (v.contact && v.contact.includes(searchQuery));

    const matchesStatus =
      statusFilter === 'All' ||
      (statusFilter === 'Pending' && v.status === 'Pending') ||
      (statusFilter === 'Approved' && v.status === 'Approved');

    return matchesSearch && matchesStatus;
  });

  const avgRating = (
    vendors.reduce((acc, v) => acc + (v.rating || 5.0), 0) / (vendors.length || 1)
  ).toFixed(1);

  return (
    <div className="space-y-6 pb-12 font-sans">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Building2 className="w-8 h-8 text-amber-500" />
            Channel Partners & Vendors
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {verifiedVendors.length} verified & approved · {pendingVendors.length} pending review from website registration
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchFromBackend}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-xs cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#f59e0b] hover:bg-amber-600 active:scale-[0.98] text-slate-950 rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            Add vendor
          </button>
        </div>
      </div>

      {/* 3 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div 
          onClick={() => setStatusFilter('Approved')}
          className={`bg-white rounded-2xl p-5 border transition-all cursor-pointer ${
            statusFilter === 'Approved' ? 'border-emerald-500 ring-2 ring-emerald-400/20 shadow-sm' : 'border-slate-200 shadow-xs hover:border-slate-300'
          }`}
        >
          <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider block">
            Approved & Verified
          </span>
          <div className="text-3xl font-extrabold text-emerald-700 mt-2">
            {verifiedVendors.length}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Visible on public Contact & Vendor directory</p>
        </div>

        <div 
          onClick={() => setStatusFilter('Pending')}
          className={`bg-white rounded-2xl p-5 border transition-all cursor-pointer ${
            statusFilter === 'Pending' ? 'border-amber-500 ring-2 ring-amber-400/20 shadow-sm' : 'border-slate-200 shadow-xs hover:border-slate-300'
          }`}
        >
          <span className="text-xs font-semibold text-amber-700 uppercase tracking-wider flex items-center justify-between">
            <span>Pending Review</span>
            {pendingVendors.length > 0 && (
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"></span>
            )}
          </span>
          <div className="text-3xl font-extrabold text-amber-600 mt-2">
            {pendingVendors.length}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Registered from website, awaiting your approval</p>
        </div>

        <div 
          onClick={() => setStatusFilter('All')}
          className={`bg-white rounded-2xl p-5 border transition-all cursor-pointer ${
            statusFilter === 'All' ? 'border-slate-900 ring-2 ring-slate-400/20 shadow-sm' : 'border-slate-200 shadow-xs hover:border-slate-300'
          }`}
        >
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
            Total Network & Avg Rating
          </span>
          <div className="text-3xl font-extrabold text-slate-900 mt-2 flex items-center gap-2">
            <span>{vendors.length}</span>
            <span className="text-base font-normal text-slate-400">·</span>
            <span className="text-amber-500 flex items-center text-2xl font-bold">
              ★ {avgRating}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Across all districts of Rajasthan</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Status Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(['All', 'Pending', 'Approved'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'All' ? `All (${vendors.length})` : st === 'Pending' ? `Pending (${pendingVendors.length})` : `Approved (${verifiedVendors.length})`}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search vendor name, district, contact..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
          />
        </div>
      </div>

      {/* Vendors Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4">Vendor & Company</th>
                <th className="py-3 px-4">Contact Info</th>
                <th className="py-3 px-4">District / State</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Approval Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 text-xs">
                    No vendors found matching your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((vendor) => (
                  <tr key={vendor.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Vendor Name + Avatar */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 bg-[#fae8c8] text-[#8a5316] border border-amber-300/50">
                          {vendor.initials}
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 block leading-tight">
                            {vendor.name}
                          </span>
                          {vendor.contactPerson && (
                            <span className="text-xs text-slate-500 block mt-0.5">
                              {vendor.contactPerson}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Contact Info */}
                    <td className="py-3.5 px-4 text-xs">
                      {vendor.contact && (
                        <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{vendor.contact}</span>
                        </div>
                      )}
                      {vendor.email && (
                        <div className="flex items-center gap-1.5 text-slate-400 text-[11px] mt-0.5">
                          <Mail className="w-3 h-3 text-slate-400" />
                          <span className="truncate max-w-[150px]">{vendor.email}</span>
                        </div>
                      )}
                    </td>

                    {/* District */}
                    <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                      <div className="font-semibold text-slate-800">{vendor.district}</div>
                      <div className="text-[11px] text-slate-400">{vendor.state || 'Rajasthan'}</div>
                    </td>

                    {/* Type */}
                    <td className="py-3.5 px-4 text-xs capitalize whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium text-[11px]">
                        {vendor.businessType || 'Dealer'}
                      </span>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {vendor.status === 'Approved' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#d4f8db] text-[#14532d]">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                          Approved
                        </span>
                      ) : vendor.status === 'Rejected' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
                          Rejected
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
                          Pending Review
                        </span>
                      )}
                    </td>

                    {/* Action Buttons */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {vendor.status === 'Pending' ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleApprove(vendor.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReject(vendor.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        </div>
                      ) : vendor.status === 'Approved' ? (
                        <button
                          type="button"
                          onClick={() => handleReject(vendor.id)}
                          className="text-[11px] text-slate-400 hover:text-rose-600 font-semibold transition-colors cursor-pointer"
                        >
                          Revoke Approval
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleApprove(vendor.id)}
                          className="text-[11px] text-emerald-600 hover:text-emerald-700 font-bold transition-colors cursor-pointer"
                        >
                          Re-approve
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Add Vendor Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Add Authorized Vendor</h3>
                <p className="text-slate-400 text-[11px]">Directly add an authorized channel partner</p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddVendorSubmit} className="space-y-3.5">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Company / Firm Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mewar Solar Energy Tech"
                  value={newVendorForm.name}
                  onChange={(e) => setNewVendorForm({ ...newVendorForm, name: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Person</label>
                  <input
                    type="text"
                    placeholder="e.g. Ramesh Kumar"
                    value={newVendorForm.contactPerson}
                    onChange={(e) => setNewVendorForm({ ...newVendorForm, contactPerson: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mobile Contact *</label>
                  <input
                    type="text"
                    required
                    placeholder="+91 98290 12345"
                    value={newVendorForm.contact}
                    onChange={(e) => setNewVendorForm({ ...newVendorForm, contact: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">District</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Udaipur, Jaipur"
                    value={newVendorForm.district}
                    onChange={(e) => setNewVendorForm({ ...newVendorForm, district: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Type</label>
                  <select
                    value={newVendorForm.businessType}
                    onChange={(e) => setNewVendorForm({ ...newVendorForm, businessType: e.target.value as any })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="dealer">Certified Dealer</option>
                    <option value="distributor">Regional Distributor</option>
                    <option value="installer">System Installer</option>
                    <option value="other">Channel Partner</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Address / Landmark</label>
                <input
                  type="text"
                  placeholder="e.g. Main Market, Opp. Bus Stand"
                  value={newVendorForm.address}
                  onChange={(e) => setNewVendorForm({ ...newVendorForm, address: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-semibold hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#f59e0b] hover:bg-amber-600 text-slate-950 rounded-lg font-bold shadow-xs cursor-pointer"
                >
                  Save & Approve
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorManagement;
