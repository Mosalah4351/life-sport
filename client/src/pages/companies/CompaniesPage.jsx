import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Building2 } from 'lucide-react';
import { companyService } from '../../services/companyService';
import Button from '../../components/atoms/Button';
import Input from '../../components/atoms/Input';
import Modal from '../../components/atoms/Modal';
import { SkeletonListItem } from '../../components/atoms/Skeleton';
import BackButton from '../../components/atoms/BackButton';

export default function CompaniesPage() {
  const { t } = useTranslation();
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);

  // Company modal state
  const [companyModal, setCompanyModal] = useState(false);
  const [companyForm, setCompanyForm] = useState({ name: '', contactPerson: '' });
  const [companyLoading, setCompanyLoading] = useState(false);

  // Contract modal state
  const [contractModal, setContractModal] = useState({ open: false, companyId: null });
  const [contractForm, setContractForm] = useState({ packageSize: '', pricePerSession: '' });
  const [contractLoading, setContractLoading] = useState(false);

  const loadCompanies = () => {
    setLoading(true);
    companyService.list().then(r => setCompanies(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => { loadCompanies(); }, []);

  const handleAddCompany = async () => {
    if (!companyForm.name || !companyForm.contactPerson) return;
    setCompanyLoading(true);
    try {
      await companyService.create(companyForm);
      loadCompanies();
      setCompanyModal(false);
      setCompanyForm({ name: '', contactPerson: '' });
    } finally { setCompanyLoading(false); }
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
    } finally { setContractLoading(false); }
  };

  const handleDeactivate = async (companyId, contractId) => {
    if (!window.confirm(t('companies.confirmDeactivate'))) return;
    await companyService.deactivateContract(companyId, contractId);
    loadCompanies();
  };

  if (loading) return (
    <div className="p-6 max-w-5xl mx-auto">
      <BackButton to="/" className="mb-4" />
      <div className="h-8 w-40 animate-pulse bg-surface-200 rounded-lg mb-6" />
      <div className="bg-white rounded-xl border border-surface-200 overflow-hidden">
        {Array.from({ length: 5 }).map((_, i) => <SkeletonListItem key={i} />)}
      </div>
    </div>
  );

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <BackButton to="/" className="mb-4" />
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-surface-900">{t('companies.title')}</h1>
        <Button id="btn-add-company" onClick={() => setCompanyModal(true)}>
          {t('companies.addCompany')}
        </Button>
      </div>

      {companies.length === 0 && (
        <div className="text-center py-16">
          <div className="w-20 h-20 mx-auto mb-6 bg-surface-100 rounded-full flex items-center justify-center">
            <Building2 className="w-10 h-10 text-surface-400" />
          </div>
          <h3 className="text-lg font-semibold text-surface-900 mb-2">{t('companies.noCompanies')}</h3>
          <p className="text-surface-500 mb-6">{t('companies.none_sub', 'Add your first company to get started')}</p>
          <Button onClick={() => setCompanyModal(true)}>{t('companies.addCompany')}</Button>
        </div>
      )}

      <div className="space-y-3">
        {companies.map(company => (
          <div key={company._id} className="bg-white rounded-xl border border-surface-200 overflow-hidden">
            {/* Company row header */}
            <button
              id={`btn-expand-${company._id}`}
              onClick={() => setExpanded(expanded === company._id ? null : company._id)}
              className="w-full flex items-center justify-between px-5 py-4 text-start hover:bg-surface-50 transition-colors">
              <div>
                <span className="font-semibold text-surface-900">{company.name}</span>
                <span className="text-sm text-surface-500 ms-3">{company.contactPerson}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-surface-500">{company.contracts?.length || 0} {t('companies.contractCount')}</span>
                <svg className={`w-4 h-4 text-surface-400 transition-transform ${expanded === company._id ? 'rotate-180' : ''}`}
                  fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </button>

            {/* Expanded contracts */}
            {expanded === company._id && (
              <div className="border-t border-surface-100 px-5 py-4">
                {company.contracts?.length > 0 ? (
                  <div className="overflow-x-auto -mx-5 px-5">
                  <table className="w-full text-sm mb-4 min-w-[400px]">
                    <thead>
                      <tr className="text-surface-500 text-xs">
                        <th className="text-start pb-2">{t('companies.fields.packageSize')}</th>
                        <th className="text-start pb-2">{t('companies.fields.pricePerSession')}</th>
                        <th className="text-start pb-2">{t('companies.status')}</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {company.contracts.map(c => (
                        <tr key={c._id} className="border-t border-surface-50">
                          <td className="py-2 font-medium">{c.packageSize} {t('companies.sessions')}</td>
                          <td className="py-2">{c.pricePerSession} {t('companies.currency')}</td>
                          <td className="py-2">
                            <span className={`text-xs font-medium ${c.active ? 'text-green-600' : 'text-surface-400'}`}>
                              {c.active ? t('companies.active') : t('companies.inactive')}
                            </span>
                          </td>
                          <td className="py-2 text-end">
                            {c.active && (
                              <button id={`btn-deactivate-${c._id}`}
                                onClick={() => handleDeactivate(company._id, c._id)}
                                className="text-xs text-red-500 hover:text-red-700">
                                {t('companies.deactivate')}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                ) : (
                  <p className="text-sm text-surface-400 mb-4">{t('companies.noContracts')}</p>
                )}
                <Button id={`btn-add-contract-${company._id}`} size="sm" variant="outline"
                  onClick={() => setContractModal({ open: true, companyId: company._id })}>
                  + {t('companies.addContract')}
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Add Company Modal */}
      <Modal isOpen={companyModal} onClose={() => setCompanyModal(false)} title={t('companies.addCompany')}>
        <div className="space-y-4">
          <Input id="input-company-name" label={t('companies.fields.name')}
            value={companyForm.name} onChange={e => setCompanyForm(f => ({ ...f, name: e.target.value }))} />
          <Input id="input-company-contact" label={t('companies.fields.contactPerson')}
            value={companyForm.contactPerson} onChange={e => setCompanyForm(f => ({ ...f, contactPerson: e.target.value }))} />
          <Button id="btn-save-company" onClick={handleAddCompany} loading={companyLoading} className="w-full">
            {t('companies.addCompany')}
          </Button>
        </div>
      </Modal>

      {/* Add Contract Modal */}
      <Modal isOpen={contractModal.open} onClose={() => setContractModal({ open: false, companyId: null })} title={t('companies.addContract')}>
        <div className="space-y-4">
          <Input id="input-package-size" type="number" label={t('companies.fields.packageSize')}
            value={contractForm.packageSize} onChange={e => setContractForm(f => ({ ...f, packageSize: e.target.value }))} />
          <Input id="input-price-per-session" type="number" label={t('companies.fields.pricePerSession')}
            value={contractForm.pricePerSession} onChange={e => setContractForm(f => ({ ...f, pricePerSession: e.target.value }))} />
          <Button id="btn-save-contract" onClick={handleAddContract} loading={contractLoading} className="w-full">
            {t('companies.addContract')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
