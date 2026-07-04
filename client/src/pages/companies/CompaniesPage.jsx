import { useEffect, useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { companyService } from '../../services/companyService';
import Button from '../../components/atoms/Button';
import Input from '../../components/atoms/Input';
import Modal from '../../components/atoms/Modal';
import Spinner from '../../components/atoms/Spinner';
import BackButton from '../../components/atoms/BackButton';
import Badge from '../../components/atoms/Badge';
import {
  Building2,
  Plus,
  Search,
  SlidersHorizontal,
  MoreVertical,
  Users,
  FileText,
  DollarSign,
  Calendar,
  Briefcase,
  ArrowUpRight,
  X,
} from 'lucide-react';

const PLAN_TYPES = ['Enterprise', 'Premium', 'Standard'];
const PLAN_COLORS = {
  Enterprise: 'bg-primary-100 text-primary-700',
  Premium: 'bg-green-100 text-green-700',
  Standard: 'bg-blue-100 text-blue-700',
};

function computeStats(companies) {
  const totalCompanies = companies.length;
  const activeContracts = companies.reduce(
    (sum, c) => sum + (c.contracts?.filter((ct) => ct.active).length || 0),
    0
  );
  const totalPatients = companies.reduce(
    (sum, c) => sum + (c.contracts?.reduce((s, ct) => s + (ct.packageSize || 0), 0) || 0),
    0
  );
  const totalRevenue = companies.reduce(
    (sum, c) =>
      sum +
      (c.contracts?.reduce((s, ct) => s + (ct.packageSize || 0) * (ct.pricePerSession || 0), 0) || 0),
    0
  );
  return { totalCompanies, activeContracts, totalPatients, totalRevenue };
}

function formatRevenue(val) {
  if (val >= 1000000) return `EGP ${(val / 1000000).toFixed(1)}M`;
  if (val >= 1000) return `EGP ${(val / 1000).toFixed(1)}K`;
  return `EGP ${val}`;
}

function getInitials(name) {
  return name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export default function CompaniesPage() {
  const { t } = useTranslation();
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(null);

  const [companyModal, setCompanyModal] = useState(false);
  const [companyForm, setCompanyForm] = useState({ name: '', contactPerson: '' });
  const [companyLoading, setCompanyLoading] = useState(false);

  const [contractModal, setContractModal] = useState({ open: false, companyId: null });
  const [contractForm, setContractForm] = useState({ packageSize: '', pricePerSession: '' });
  const [contractLoading, setContractLoading] = useState(false);

  const loadCompanies = () => {
    setLoading(true);
    companyService
      .list()
      .then((r) => setCompanies(r.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCompanies();
  }, []);

  useEffect(() => {
    const close = () => setMenuOpen(null);
    if (menuOpen !== null) {
      document.addEventListener('click', close);
      return () => document.removeEventListener('click', close);
    }
  }, [menuOpen]);

  const stats = useMemo(() => computeStats(companies), [companies]);

  const filteredCompanies = useMemo(() => {
    if (!searchQuery.trim()) return companies;
    const q = searchQuery.toLowerCase();
    return companies.filter(
      (c) =>
        c.name?.toLowerCase().includes(q) || c.contactPerson?.toLowerCase().includes(q)
    );
  }, [companies, searchQuery]);

  const handleAddCompany = async () => {
    if (!companyForm.name || !companyForm.contactPerson) return;
    setCompanyLoading(true);
    try {
      await companyService.create(companyForm);
      loadCompanies();
      setCompanyModal(false);
      setCompanyForm({ name: '', contactPerson: '' });
    } finally {
      setCompanyLoading(false);
    }
  };

  const handleAddContract = async () => {
    const { companyId } = contractModal;
    const size = parseInt(contractForm.packageSize, 10);
    const price = parseFloat(contractForm.pricePerSession);
    if (!size || !price) return;
    setContractLoading(true);
    try {
      await companyService.createContract(companyId, { packageSize: size, pricePerSession: price });
      loadCompanies();
      setContractModal({ open: false, companyId: null });
      setContractForm({ packageSize: '', pricePerSession: '' });
    } finally {
      setContractLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Spinner />
      </div>
    );
  }

  const statCards = [
    {
      key: 'total',
      label: t('companies.totalCompanies') || 'Total Companies',
      value: stats.totalCompanies,
      trend: '+1',
      icon: Building2,
      iconBg: 'bg-primary-100',
      iconColor: 'text-primary-600',
    },
    {
      key: 'active',
      label: t('companies.activeContracts') || 'Active Contracts',
      value: stats.activeContracts,
      trend: '+2',
      icon: FileText,
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-600',
    },
    {
      key: 'patients',
      label: t('companies.totalPatients') || 'Total Patients',
      value: stats.totalPatients,
      trend: '+23',
      icon: Users,
      iconBg: 'bg-violet-100',
      iconColor: 'text-violet-600',
    },
    {
      key: 'revenue',
      label: t('companies.totalRevenue') || 'Total Revenue',
      value: formatRevenue(stats.totalRevenue),
      trend: '+18%',
      icon: DollarSign,
      iconBg: 'bg-amber-100',
      iconColor: 'text-amber-600',
      isText: true,
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto">
      <BackButton to="/" className="mb-4" />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-surface-900">
            {t('companies.title') || 'Companies'}
          </h1>
          <p className="text-sm text-surface-500 mt-1">
            {t('companies.subtitle') || 'Corporate client accounts and contracts'}
          </p>
        </div>
        <Button id="btn-add-company" onClick={() => setCompanyModal(true)} className="self-start">
          <Plus className="w-4 h-4" />
          {t('companies.addCompany') || 'Add Company'}
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.key}
              className="bg-white rounded-xl border border-surface-200 p-5 flex items-center gap-4"
            >
              <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${card.iconBg}`}>
                <Icon className={`w-5 h-5 ${card.iconColor}`} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  {card.isText ? (
                    <span className="text-lg font-bold text-surface-900 truncate">{card.value}</span>
                  ) : (
                    <span className="text-2xl font-bold text-surface-900">{card.value}</span>
                  )}
                  <span className="inline-flex items-center gap-0.5 text-xs font-medium text-primary-600">
                    <ArrowUpRight className="w-3 h-3" />
                    {card.trend}
                  </span>
                </div>
                <p className="text-xs text-surface-500 mt-0.5 truncate">{card.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('companies.searchPlaceholder') || 'Search companies...'}
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-surface-200 bg-white text-surface-900 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors duration-200"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded text-surface-400 hover:text-surface-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <Button variant="outline" className="self-start sm:self-auto">
          <SlidersHorizontal className="w-4 h-4" />
          {t('companies.filter') || 'Filter'}
        </Button>
      </div>

      {filteredCompanies.length === 0 ? (
        <div className="bg-white rounded-xl border border-surface-200 p-12 text-center">
          <Building2 className="w-12 h-12 text-surface-300 mx-auto mb-3" />
          <p className="text-sm font-semibold text-surface-700">
            {t('companies.noCompanies') || 'No companies found'}
          </p>
          <p className="text-xs text-surface-400 mt-1">
            {searchQuery
              ? t('companies.noSearchResults') || 'Try adjusting your search'
              : t('companies.addFirst') || 'Add your first company to get started'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredCompanies.map((company, idx) => {
            const activeCount = company.contracts?.filter((c) => c.active).length || 0;
            const contractCount = company.contracts?.length || 0;
            const totalSessions = company.contracts?.reduce((s, c) => s + (c.packageSize || 0), 0) || 0;
            const totalSpent = company.contracts?.reduce(
              (s, c) => s + (c.packageSize || 0) * (c.pricePerSession || 0),
              0
            ) || 0;
            const hasActive = activeCount > 0;
            const planType = PLAN_TYPES[idx % PLAN_TYPES.length];

            return (
              <div
                key={company._id}
                className="bg-white rounded-xl border border-surface-200 p-5 hover:shadow-md transition-shadow duration-200 flex flex-col"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex-shrink-0 w-11 h-11 rounded-full bg-primary-100 flex items-center justify-center">
                      <span className="text-sm font-bold text-primary-700">
                        {getInitials(company.name)}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-surface-900 truncate">
                        {company.name}
                      </h2>
                      <p className="text-xs text-surface-500 truncate">{company.contactPerson}</p>
                    </div>
                  </div>
                  <div className="relative flex-shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuOpen(menuOpen === company._id ? null : company._id);
                      }}
                      className="p-1.5 rounded-lg text-surface-400 hover:text-surface-600 hover:bg-surface-100 transition-colors"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                    {menuOpen === company._id && (
                      <div className="absolute right-0 top-full mt-1 w-48 bg-white border border-surface-200 rounded-lg shadow-lg z-10 py-1">
                        <button
                          onClick={() => {
                            setMenuOpen(null);
                            setContractModal({ open: true, companyId: company._id });
                          }}
                          className="w-full text-start px-4 py-2 text-sm text-surface-700 hover:bg-surface-50 flex items-center gap-2"
                        >
                          <Plus className="w-4 h-4" />
                          {t('companies.addContract') || 'Add Contract'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 mb-4">
                  <Badge variant={hasActive ? 'success' : 'neutral'} size="sm">
                    {hasActive ? t('companies.active') || 'Active' : t('companies.inactive') || 'Inactive'}
                  </Badge>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${PLAN_COLORS[planType]}`}
                  >
                    {planType}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 mt-auto pt-4 border-t border-surface-100">
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1 mb-0.5">
                      <Users className="w-3.5 h-3.5 text-surface-400" />
                    </div>
                    <p className="text-sm font-bold text-surface-900">{contractCount}</p>
                    <p className="text-xs text-surface-500">{t('companies.contracts') || 'Contracts'}</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1 mb-0.5">
                      <Briefcase className="w-3.5 h-3.5 text-surface-400" />
                    </div>
                    <p className="text-sm font-bold text-surface-900">{totalSessions}</p>
                    <p className="text-xs text-surface-500">{t('companies.sessions') || 'Sessions'}</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1 mb-0.5">
                      <DollarSign className="w-3.5 h-3.5 text-surface-400" />
                    </div>
                    <p className="text-sm font-bold text-surface-900">
                      {formatRevenue(totalSpent)}
                    </p>
                    <p className="text-xs text-surface-500">{t('companies.revenue') || 'Revenue'}</p>
                  </div>
                </div>

                {contractCount > 0 && (
                  <div className="mt-3 pt-3 border-t border-surface-100">
                    <div className="flex items-center gap-1.5 text-xs text-surface-500">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>
                        {activeCount} {t('companies.activeContractsLower') || 'active contract'}
                        {activeCount !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={companyModal}
        onClose={() => setCompanyModal(false)}
        title={t('companies.addCompany') || 'Add Company'}
      >
        <div className="space-y-4">
          <Input
            id="input-company-name"
            label={t('companies.fields.name') || 'Company Name'}
            value={companyForm.name}
            onChange={(e) => setCompanyForm((f) => ({ ...f, name: e.target.value }))}
          />
          <Input
            id="input-company-contact"
            label={t('companies.fields.contactPerson') || 'Contact Person'}
            value={companyForm.contactPerson}
            onChange={(e) => setCompanyForm((f) => ({ ...f, contactPerson: e.target.value }))}
          />
          <Button
            id="btn-save-company"
            onClick={handleAddCompany}
            loading={companyLoading}
            fullWidth
          >
            {t('companies.addCompany') || 'Add Company'}
          </Button>
        </div>
      </Modal>

      <Modal
        isOpen={contractModal.open}
        onClose={() => setContractModal({ open: false, companyId: null })}
        title={t('companies.addContract') || 'Add Contract'}
      >
        <div className="space-y-4">
          <Input
            id="input-package-size"
            type="number"
            label={t('companies.fields.packageSize') || 'Package Size (sessions)'}
            value={contractForm.packageSize}
            onChange={(e) => setContractForm((f) => ({ ...f, packageSize: e.target.value }))}
          />
          <Input
            id="input-price-per-session"
            type="number"
            label={t('companies.fields.pricePerSession') || 'Price per Session (EGP)'}
            value={contractForm.pricePerSession}
            onChange={(e) => setContractForm((f) => ({ ...f, pricePerSession: e.target.value }))}
          />
          <Button
            id="btn-save-contract"
            onClick={handleAddContract}
            loading={contractLoading}
            fullWidth
          >
            {t('companies.addContract') || 'Add Contract'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
