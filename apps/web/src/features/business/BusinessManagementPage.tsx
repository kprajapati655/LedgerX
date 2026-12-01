import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Badge, Button, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import { useTenantContext } from '../../hooks/useTenantContext';
import { accountingService } from '../../services/accountingService';
import { formatMinor } from '../../utils/money';

type BusinessTab = 'parties' | 'orders' | 'inventory' | 'treasury' | 'centres';

export function BusinessManagementPage() {
  const { activeOrganisation, activeEntity } = useTenantContext();
  const activeOrganisationId = activeOrganisation?.id ?? null;
  const activeEntityId = activeEntity?.id ?? null;
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<BusinessTab>('parties');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Party form
  const [partyType, setPartyType] = useState<'CUSTOMER' | 'VENDOR'>('CUSTOMER');
  const [partyName, setPartyName] = useState('Horizon Retail Ltd');
  const [partyTaxId, setPartyTaxId] = useState('27AAACH1234A1Z5');

  // Order/Bill form
  const [selectedPartyId, setSelectedPartyId] = useState('');
  const [orderKind, setOrderKind] = useState<
    'SALES_ORDER' | 'PURCHASE_ORDER' | 'SALES_BILL' | 'PURCHASE_BILL'
  >('SALES_BILL');
  const [orderNumber, setOrderNumber] = useState('SB-2026-001');
  const [orderDate, setOrderDate] = useState('2026-12-01');
  const [orderMajor, setOrderMajor] = useState('25000');

  // Warehouse & Inventory forms
  const [whCode, setWhCode] = useState('WH-MUM');
  const [whName, setWhName] = useState('Mumbai Central Warehouse');
  const [selectedWarehouseId, setSelectedWarehouseId] = useState('');
  const [sku, setSku] = useState('SKU-101');
  const [itemName, setItemName] = useState('Enterprise Router');
  const [valuationMethod, setValuationMethod] = useState<'FIFO' | 'WEIGHTED_AVERAGE'>('FIFO');
  const [qtyOnHand, setQtyOnHand] = useState('50');
  const [unitCostMajor, setUnitCostMajor] = useState('1200');

  // Treasury, Fixed Assets, Payroll
  const [treasuryKind, setTreasuryKind] = useState<'CASH' | 'BANK'>('BANK');
  const [treasuryName, setTreasuryName] = useState('HDFC Current A/c');
  const [treasuryOpeningMajor, setTreasuryOpeningMajor] = useState('250000');

  const [assetCode, setAssetCode] = useState('FA-001');
  const [assetName, setAssetName] = useState('CNC Machine');
  const [assetCostMajor, setAssetCostMajor] = useState('150000');

  const [payrollPeriod, setPayrollPeriod] = useState('Dec 2026');
  const [employeeCount, setEmployeeCount] = useState('12');
  const [grossPayMajor, setGrossPayMajor] = useState('420000');

  // Centres
  const [centreType, setCentreType] = useState<'COST_CENTRE' | 'PROFIT_CENTRE'>('PROFIT_CENTRE');
  const [centreCode, setCentreCode] = useState('PC-WEST');
  const [centreName, setCentreName] = useState('West Region Sales');
  const [centreBudgetMajor, setCentreBudgetMajor] = useState('1000000');

  const partiesQuery = useQuery({
    queryKey: ['business-parties', activeOrganisationId, activeEntityId],
    queryFn: () =>
      accountingService.listBusinessParties(
        activeOrganisationId!,
        activeEntityId!,
      ),
    enabled: Boolean(activeOrganisationId && activeEntityId),
  });

  const ordersQuery = useQuery({
    queryKey: ['business-orders', activeOrganisationId, activeEntityId],
    queryFn: () =>
      accountingService.listBusinessOrders(
        activeOrganisationId!,
        activeEntityId!,
      ),
    enabled: Boolean(activeOrganisationId && activeEntityId),
  });

  const warehousesQuery = useQuery({
    queryKey: ['business-warehouses', activeOrganisationId, activeEntityId],
    queryFn: () =>
      accountingService.listWarehouses(activeOrganisationId!, activeEntityId!),
    enabled: Boolean(activeOrganisationId && activeEntityId),
  });

  const inventoryQuery = useQuery({
    queryKey: ['business-inventory', activeOrganisationId, activeEntityId],
    queryFn: () =>
      accountingService.listInventory(activeOrganisationId!, activeEntityId!),
    enabled: Boolean(activeOrganisationId && activeEntityId),
  });

  const treasuryQuery = useQuery({
    queryKey: ['business-treasury', activeOrganisationId, activeEntityId],
    queryFn: () =>
      accountingService.listTreasuryAccounts(
        activeOrganisationId!,
        activeEntityId!,
      ),
    enabled: Boolean(activeOrganisationId && activeEntityId),
  });

  const assetsQuery = useQuery({
    queryKey: ['business-assets', activeOrganisationId, activeEntityId],
    queryFn: () =>
      accountingService.listFixedAssets(activeOrganisationId!, activeEntityId!),
    enabled: Boolean(activeOrganisationId && activeEntityId),
  });

  const payrollQuery = useQuery({
    queryKey: ['business-payroll', activeOrganisationId, activeEntityId],
    queryFn: () =>
      accountingService.listPayrollRuns(activeOrganisationId!, activeEntityId!),
    enabled: Boolean(activeOrganisationId && activeEntityId),
  });

  const centresQuery = useQuery({
    queryKey: ['business-centres', activeOrganisationId, activeEntityId],
    queryFn: () =>
      accountingService.listResponsibilityCentres(
        activeOrganisationId!,
        activeEntityId!,
      ),
    enabled: Boolean(activeOrganisationId && activeEntityId),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['business-parties'] });
    queryClient.invalidateQueries({ queryKey: ['business-orders'] });
    queryClient.invalidateQueries({ queryKey: ['business-warehouses'] });
    queryClient.invalidateQueries({ queryKey: ['business-inventory'] });
    queryClient.invalidateQueries({ queryKey: ['business-treasury'] });
    queryClient.invalidateQueries({ queryKey: ['business-assets'] });
    queryClient.invalidateQueries({ queryKey: ['business-payroll'] });
    queryClient.invalidateQueries({ queryKey: ['business-centres'] });
  };

  const createPartyMutation = useMutation({
    mutationFn: () =>
      accountingService.createBusinessParty(
        activeOrganisationId!,
        activeEntityId!,
        {
          partyType,
          name: partyName,
          taxId: partyTaxId,
          creditLimitMinor: 0,
        },
      ),
    onSuccess: (p) => {
      setErrorMessage(null);
      if (!selectedPartyId) setSelectedPartyId(p.id);
      invalidateAll();
    },
    onError: (e) => setErrorMessage(e.message),
  });

  const createOrderMutation = useMutation({
    mutationFn: () =>
      accountingService.createBusinessOrder(
        activeOrganisationId!,
        activeEntityId!,
        {
          partyId: selectedPartyId || (partiesQuery.data?.[0]?.id ?? ''),
          orderKind,
          orderNumber,
          orderDate,
          totalMinor: Math.round(Number(orderMajor || 0) * 100),
          postToAccounting: true,
        },
      ),
    onSuccess: () => {
      setErrorMessage(null);
      invalidateAll();
    },
    onError: (e) => setErrorMessage(e.message),
  });

  const settleOrderMutation = useMutation({
    mutationFn: (order: { id: string; totalMinor: number; paidMinor: number }) =>
      accountingService.settleBusinessOrder(
        activeOrganisationId!,
        activeEntityId!,
        order.id,
        { amountMinor: Math.max(0, order.totalMinor - order.paidMinor) },
      ),
    onSuccess: () => invalidateAll(),
  });

  const createWarehouseMutation = useMutation({
    mutationFn: () =>
      accountingService.createWarehouse(
        activeOrganisationId!,
        activeEntityId!,
        { code: whCode, name: whName },
      ),
    onSuccess: (w) => {
      setErrorMessage(null);
      if (!selectedWarehouseId) setSelectedWarehouseId(w.id);
      invalidateAll();
    },
    onError: (e) => setErrorMessage(e.message),
  });

  const createInventoryMutation = useMutation({
    mutationFn: () =>
      accountingService.createInventoryItem(
        activeOrganisationId!,
        activeEntityId!,
        {
          warehouseId:
            selectedWarehouseId || (warehousesQuery.data?.[0]?.id ?? ''),
          sku,
          name: itemName,
          valuationMethod,
          qtyOnHand: Number(qtyOnHand || 0),
          unitCostMinor: Math.round(Number(unitCostMajor || 0) * 100),
        },
      ),
    onSuccess: () => {
      setErrorMessage(null);
      invalidateAll();
    },
    onError: (e) => setErrorMessage(e.message),
  });

  const createTreasuryMutation = useMutation({
    mutationFn: () =>
      accountingService.createTreasuryAccount(
        activeOrganisationId!,
        activeEntityId!,
        {
          accountKind: treasuryKind,
          accountName: treasuryName,
          bankName: treasuryKind === 'BANK' ? 'HDFC Bank' : '',
          openingBalanceMinor: Math.round(
            Number(treasuryOpeningMajor || 0) * 100,
          ),
        },
      ),
    onSuccess: () => invalidateAll(),
    onError: (e) => setErrorMessage(e.message),
  });

  const createAssetMutation = useMutation({
    mutationFn: () =>
      accountingService.createFixedAsset(
        activeOrganisationId!,
        activeEntityId!,
        {
          assetCode,
          name: assetName,
          acquisitionDate: orderDate,
          costMinor: Math.round(Number(assetCostMajor || 0) * 100),
          usefulLifeMonths: 60,
        },
      ),
    onSuccess: () => invalidateAll(),
    onError: (e) => setErrorMessage(e.message),
  });

  const createPayrollMutation = useMutation({
    mutationFn: () =>
      accountingService.createPayrollRun(
        activeOrganisationId!,
        activeEntityId!,
        {
          periodLabel: payrollPeriod,
          employeeCount: Number(employeeCount || 1),
          grossPayMinor: Math.round(Number(grossPayMajor || 0) * 100),
          deductionsMinor: 0,
        },
      ),
    onSuccess: () => invalidateAll(),
    onError: (e) => setErrorMessage(e.message),
  });

  const createCentreMutation = useMutation({
    mutationFn: () =>
      accountingService.createResponsibilityCentre(
        activeOrganisationId!,
        activeEntityId!,
        {
          centreType,
          code: centreCode,
          name: centreName,
          budgetMinor: Math.round(Number(centreBudgetMajor || 0) * 100),
          actualMinor: 0,
        },
      ),
    onSuccess: () => invalidateAll(),
    onError: (e) => setErrorMessage(e.message),
  });

  if (!activeOrganisationId || !activeEntityId || !activeEntity) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Business Management"
          description="Customers, vendors, sales/purchases, inventory, warehouses, stock valuation, orders, billing, AR/AP, cash & bank, fixed assets, payroll, and responsibility centres."
        />
        <EmptyState
          title="Select an organisation and legal entity first"
          description="Use the Administration workspace to select an active organisation and legal entity before managing business operations."
        />
      </div>
    );
  }

  const currency = activeEntity.baseCurrency;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Business Management"
        description={`Integrated ERP operations with automatic accounting voucher posting for ${activeEntity.name} (${currency})`}
      />

      {errorMessage ? (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          {errorMessage}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            ['parties', 'Customers, Vendors & AR/AP'],
            ['orders', 'Sales, Purchases, Orders & Billing'],
            ['inventory', 'Inventory, Warehouses & Valuation'],
            ['treasury', 'Cash, Bank, Fixed Assets & Payroll'],
            ['centres', 'Cost Centres, Profit Centres & Budgets'],
          ] as const
        ).map(([tabKey, label]) => (
          <button
            key={tabKey}
            type="button"
            onClick={() => setActiveTab(tabKey)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              activeTab === tabKey
                ? 'bg-slate-900 text-white'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'parties' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="Add Customer or Vendor">
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={partyType}
                  onChange={(e) =>
                    setPartyType(e.target.value as 'CUSTOMER' | 'VENDOR')
                  }
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                >
                  <option value="CUSTOMER">Customer (Receivable)</option>
                  <option value="VENDOR">Vendor (Payable)</option>
                </select>
                <input
                  value={partyTaxId}
                  onChange={(e) => setPartyTaxId(e.target.value)}
                  placeholder="Tax ID / GSTIN"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <input
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder="Party Name"
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5"
              />
              <Button
                onClick={() => createPartyMutation.mutate()}
                disabled={createPartyMutation.isPending}
              >
                Save Party
              </Button>
            </div>
          </Panel>

          <Panel title="Customers & Vendors (Receivables / Payables)">
            <div className="space-y-2 text-xs">
              {(partiesQuery.data ?? []).map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded border border-slate-200 p-2.5"
                >
                  <div>
                    <div className="font-medium text-slate-900">
                      [{p.partyType}] {p.name}
                    </div>
                    <div className="text-slate-500">Tax ID: {p.taxId || '—'}</div>
                  </div>
                  <Badge tone="neutral">
                    Outstanding: {currency} {formatMinor(p.outstandingMinor)}
                  </Badge>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      ) : null}

      {activeTab === 'orders' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="Create Sales / Purchase Order or Bill (Accounting Integrated)">
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={selectedPartyId || (partiesQuery.data?.[0]?.id ?? '')}
                  onChange={(e) => setSelectedPartyId(e.target.value)}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                >
                  {(partiesQuery.data ?? []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.partyType})
                    </option>
                  ))}
                </select>
                <select
                  value={orderKind}
                  onChange={(e) =>
                    setOrderKind(e.target.value as typeof orderKind)
                  }
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                >
                  <option value="SALES_BILL">Sales Bill (Posts Voucher)</option>
                  <option value="PURCHASE_BILL">Purchase Bill (Posts Voucher)</option>
                  <option value="SALES_ORDER">Sales Order</option>
                  <option value="PURCHASE_ORDER">Purchase Order</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="Doc Number"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <input
                  type="date"
                  value={orderDate}
                  onChange={(e) => setOrderDate(e.target.value)}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <input
                  value={orderMajor}
                  onChange={(e) => setOrderMajor(e.target.value)}
                  placeholder={`Amount (${currency})`}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
              </div>
              <Button
                onClick={() => createOrderMutation.mutate()}
                disabled={createOrderMutation.isPending}
              >
                Create Document & Integrate Accounting
              </Button>
            </div>
          </Panel>

          <Panel title="Orders & Billing Register">
            <div className="space-y-2 text-xs">
              {(ordersQuery.data ?? []).map((o) => (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 p-2.5"
                >
                  <div>
                    <div className="font-medium text-slate-900">
                      [{o.orderKind}] {o.orderNumber} — {currency}{' '}
                      {formatMinor(o.totalMinor)}
                    </div>
                    <div className="text-slate-500">
                      Date: {o.orderDate} | Voucher:{' '}
                      {o.linkedVoucherId ?? 'Not Posted'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={o.status === 'SETTLED' ? 'success' : 'warning'}>
                      {o.status}
                    </Badge>
                    {o.status !== 'SETTLED' ? (
                      <Button
                        variant="secondary"
                        onClick={() => settleOrderMutation.mutate(o)}
                      >
                        Settle
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      ) : null}

      {activeTab === 'inventory' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="Warehouses & Stock Valuation (FIFO / Weighted Average)">
            <div className="space-y-3 text-xs">
              <div className="flex gap-2">
                <input
                  value={whCode}
                  onChange={(e) => setWhCode(e.target.value)}
                  placeholder="Code"
                  className="w-28 rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <input
                  value={whName}
                  onChange={(e) => setWhName(e.target.value)}
                  placeholder="Warehouse Name"
                  className="flex-1 rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <Button
                  variant="secondary"
                  onClick={() => createWarehouseMutation.mutate()}
                >
                  Add Warehouse
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <select
                  value={
                    selectedWarehouseId || (warehousesQuery.data?.[0]?.id ?? '')
                  }
                  onChange={(e) => setSelectedWarehouseId(e.target.value)}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                >
                  {(warehousesQuery.data ?? []).map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.code} — {w.name}
                    </option>
                  ))}
                </select>
                <select
                  value={valuationMethod}
                  onChange={(e) =>
                    setValuationMethod(
                      e.target.value as 'FIFO' | 'WEIGHTED_AVERAGE',
                    )
                  }
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                >
                  <option value="FIFO">FIFO</option>
                  <option value="WEIGHTED_AVERAGE">Weighted Average</option>
                </select>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <input
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="SKU"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <input
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="Item Name"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <input
                  value={qtyOnHand}
                  onChange={(e) => setQtyOnHand(e.target.value)}
                  placeholder="Qty"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
                <input
                  value={unitCostMajor}
                  onChange={(e) => setUnitCostMajor(e.target.value)}
                  placeholder="Unit Cost"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
              </div>
              <Button onClick={() => createInventoryMutation.mutate()}>
                Add Inventory Item
              </Button>
            </div>
          </Panel>

          <Panel title="Inventory & Stock Valuation Register">
            <div className="space-y-2 text-xs">
              {(inventoryQuery.data ?? []).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded border border-slate-200 p-2.5"
                >
                  <div>
                    <div className="font-medium text-slate-900">
                      {item.sku} — {item.name}
                    </div>
                    <div className="text-slate-500">
                      Method: {item.valuationMethod} | Qty: {item.qtyOnHand}
                    </div>
                  </div>
                  <Badge tone="success">
                    Value: {currency} {formatMinor(item.totalValueMinor)}
                  </Badge>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      ) : null}

      {activeTab === 'treasury' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Panel title="Cash & Bank Management">
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={treasuryKind}
                  onChange={(e) =>
                    setTreasuryKind(e.target.value as 'CASH' | 'BANK')
                  }
                  className="rounded-md border border-slate-300 px-2 py-1.5"
                >
                  <option value="BANK">Bank Account</option>
                  <option value="CASH">Cash Register</option>
                </select>
                <input
                  value={treasuryOpeningMajor}
                  onChange={(e) => setTreasuryOpeningMajor(e.target.value)}
                  className="rounded-md border border-slate-300 px-2 py-1.5 tabular-nums"
                />
              </div>
              <input
                value={treasuryName}
                onChange={(e) => setTreasuryName(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-2 py-1.5"
              />
              <Button onClick={() => createTreasuryMutation.mutate()}>
                Add Account
              </Button>
              <div className="space-y-1.5 pt-2">
                {(treasuryQuery.data ?? []).map((t) => (
                  <div
                    key={t.id}
                    className="flex justify-between rounded border border-slate-200 p-2"
                  >
                    <span>
                      [{t.accountKind}] {t.accountName}
                    </span>
                    <span className="font-medium tabular-nums">
                      {currency} {formatMinor(t.balanceMinor)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Panel>

          <Panel title="Fixed Assets Register">
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={assetCode}
                  onChange={(e) => setAssetCode(e.target.value)}
                  className="rounded-md border border-slate-300 px-2 py-1.5"
                />
                <input
                  value={assetCostMajor}
                  onChange={(e) => setAssetCostMajor(e.target.value)}
                  className="rounded-md border border-slate-300 px-2 py-1.5 tabular-nums"
                />
              </div>
              <input
                value={assetName}
                onChange={(e) => setAssetName(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-2 py-1.5"
              />
              <Button onClick={() => createAssetMutation.mutate()}>
                Capitalize Fixed Asset
              </Button>
              <div className="space-y-1.5 pt-2">
                {(assetsQuery.data ?? []).map((a) => (
                  <div
                    key={a.id}
                    className="flex justify-between rounded border border-slate-200 p-2"
                  >
                    <span>
                      {a.assetCode} — {a.name}
                    </span>
                    <span className="font-medium tabular-nums">
                      {currency} {formatMinor(a.costMinor)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Panel>

          <Panel title="Payroll Integration">
            <div className="space-y-2 text-xs">
              <input
                value={payrollPeriod}
                onChange={(e) => setPayrollPeriod(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-2 py-1.5"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={employeeCount}
                  onChange={(e) => setEmployeeCount(e.target.value)}
                  placeholder="Employees"
                  className="rounded-md border border-slate-300 px-2 py-1.5 tabular-nums"
                />
                <input
                  value={grossPayMajor}
                  onChange={(e) => setGrossPayMajor(e.target.value)}
                  placeholder="Gross Pay"
                  className="rounded-md border border-slate-300 px-2 py-1.5 tabular-nums"
                />
              </div>
              <Button onClick={() => createPayrollMutation.mutate()}>
                Post Payroll Run
              </Button>
              <div className="space-y-1.5 pt-2">
                {(payrollQuery.data ?? []).map((pr) => (
                  <div
                    key={pr.id}
                    className="flex justify-between rounded border border-slate-200 p-2"
                  >
                    <span>
                      {pr.periodLabel} ({pr.employeeCount} emp)
                    </span>
                    <span className="font-medium tabular-nums">
                      {currency} {formatMinor(pr.netPayMinor)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Panel>
        </div>
      ) : null}

      {activeTab === 'centres' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="Cost Centres, Profit Centres & Budget Management">
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={centreType}
                  onChange={(e) =>
                    setCentreType(
                      e.target.value as 'COST_CENTRE' | 'PROFIT_CENTRE',
                    )
                  }
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                >
                  <option value="PROFIT_CENTRE">Profit Centre</option>
                  <option value="COST_CENTRE">Cost Centre</option>
                </select>
                <input
                  value={centreCode}
                  onChange={(e) => setCentreCode(e.target.value)}
                  placeholder="Code"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={centreName}
                  onChange={(e) => setCentreName(e.target.value)}
                  placeholder="Name"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <input
                  value={centreBudgetMajor}
                  onChange={(e) => setCentreBudgetMajor(e.target.value)}
                  placeholder={`Budget (${currency})`}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
              </div>
              <Button onClick={() => createCentreMutation.mutate()}>
                Add Responsibility Centre
              </Button>
            </div>
          </Panel>

          <Panel title="Responsibility Centres">
            <div className="space-y-2 text-xs">
              {(centresQuery.data ?? []).map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded border border-slate-200 p-2.5"
                >
                  <div>
                    <div className="font-medium text-slate-900">
                      [{c.centreType}] {c.code} — {c.name}
                    </div>
                  </div>
                  <Badge tone="neutral">
                    Budget: {currency} {formatMinor(c.budgetMinor)}
                  </Badge>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}
