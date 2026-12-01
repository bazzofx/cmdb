import { useState, useEffect, useMemo } from 'react';
import {
  Network as NetIcon,
  Server,
  Database,
  Cpu,
  Building2,
  Share2,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { api } from '../../services/api.js';
import type { TopologyHostGroup } from '../../services/api.js';
import type { ServerRecord } from '../../types/index.js';

/** Maximum items shown at once inside any topology card. */
const CARD_PAGE_SIZE = 5;
/** Host cards shown per page in the Hosts view. */
const HOSTS_PER_PAGE = 12;

interface InfrastructureMapViewProps {
  onSelectServer: (id: string) => void;
  onFilterInventory: (filters: Record<string, string>) => void;
}

/** Prev/next footer shared by every card list. */
const PagerFooter: React.FC<{
  page: number;
  totalPages: number;
  total: number;
  onPage: (page: number) => void;
}> = ({ page, totalPages, total, onPage }) =>
  totalPages <= 1 ? null : (
    <div className="flex items-center justify-between pt-1.5 text-[10px] font-mono text-slate-400">
      <span>
        {(page - 1) * CARD_PAGE_SIZE + 1}-{Math.min(page * CARD_PAGE_SIZE, total)} of {total}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={page <= 1}
          onClick={e => {
            e.stopPropagation();
            onPage(page - 1);
          }}
          className="p-0.5 rounded bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-default cursor-pointer"
          aria-label="Previous page"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <span>
          {page}/{totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={e => {
            e.stopPropagation();
            onPage(page + 1);
          }}
          className="p-0.5 rounded bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-default cursor-pointer"
          aria-label="Next page"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );

/** Client-side list that shows at most CARD_PAGE_SIZE items at a time. */
function PagedList<T>({
  items,
  className,
  render,
}: {
  items: T[];
  className?: string;
  render: (item: T) => React.ReactNode;
}) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / CARD_PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const slice = items.slice((current - 1) * CARD_PAGE_SIZE, current * CARD_PAGE_SIZE);
  return (
    <>
      <div className={className}>{slice.map(render)}</div>
      <PagerFooter page={current} totalPages={totalPages} total={items.length} onPage={setPage} />
    </>
  );
}

/** One Host card: summary from the group, VMs fetched 5 per page from the server. */
const HostCard: React.FC<{
  group: TopologyHostGroup;
  onSelectServer: (id: string) => void;
}> = ({ group, onSelectServer }) => {
  const [page, setPage] = useState(1);
  const [vms, setVms] = useState<ServerRecord[]>([]);
  const [total, setTotal] = useState(group.vm_count);
  const [totalPages, setTotalPages] = useState(Math.max(1, Math.ceil(group.vm_count / CARD_PAGE_SIZE)));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getTopologyHostVms(group.host, page, CARD_PAGE_SIZE)
      .then(res => {
        if (cancelled) return;
        setVms(res.items);
        setTotal(res.total);
        setTotalPages(res.total_pages);
      })
      .catch(err => console.error('Failed to load hosted VMs:', err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [group.host, page]);

  const isCrossTenant = group.business_units.length > 1;

  return (
    <div
      className={`p-5 rounded-xl soc-glass-panel border space-y-4 ${
        isCrossTenant ? 'border-amber-500/30 bg-amber-950/[0.04]' : 'border-white/10'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-blue-400 shrink-0" />
            <span className="font-mono text-sm font-bold text-white truncate" title={group.host}>
              {group.host}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-400 font-mono">
            <span>DC: {group.datacenter || '—'}</span>
            <span>•</span>
            <span>{group.vm_count} Hosted VM(s)</span>
            <span>•</span>
            <span className="text-emerald-400">{group.powered_on} on</span>
          </div>
        </div>
        {isCrossTenant && (
          <span className="shrink-0 text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
            Shared across {group.business_units.length} BUs
          </span>
        )}
      </div>

      <div className="space-y-2 pt-2 border-t border-white/5">
        <span className="text-[10px] font-mono uppercase text-slate-400 tracking-wider">
          Virtual Machines on this Host:
        </span>
        <div className={`space-y-1.5 ${loading ? 'opacity-60' : ''}`}>
          {vms.map(vm => (
            <div
              key={vm.id}
              onClick={() => onSelectServer(vm.id)}
              className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5 hover:border-blue-400/30 hover:bg-white/[0.05] transition-all flex items-center justify-between gap-2 cursor-pointer text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Server className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-white font-medium truncate">{vm.vm}</span>
                    <span className="text-cyan-400 text-[11px]">{vm.primary_ip_address}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {[vm.product, vm.function].filter(Boolean).join(' • ') || '—'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-purple-300 font-medium text-[11px]">{vm.business_unit}</span>
                <span
                  className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${
                    vm.power_state === 'poweredOn'
                      ? 'text-emerald-400 bg-emerald-500/10'
                      : 'text-rose-400 bg-rose-500/10'
                  }`}
                >
                  {vm.power_state}
                </span>
              </div>
            </div>
          ))}
        </div>
        <PagerFooter page={page} totalPages={totalPages} total={total} onPage={setPage} />
      </div>
    </div>
  );
};

export const InfrastructureMapView: React.FC<InfrastructureMapViewProps> = ({
  onSelectServer,
  onFilterInventory,
}) => {
  const [servers, setServers] = useState<ServerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'datacenter' | 'hypervisor' | 'network' | 'business_unit'>('hypervisor');

  // Host view: grouped on the server and paged
  const [hostGroups, setHostGroups] = useState<TopologyHostGroup[]>([]);
  const [hostPage, setHostPage] = useState(1);
  const [hostTotalPages, setHostTotalPages] = useState(1);
  const [totalHosts, setTotalHosts] = useState(0);
  const [totalVms, setTotalVms] = useState(0);
  const [hostSearch, setHostSearch] = useState('');
  const [hostQuery, setHostQuery] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      setHostQuery(hostSearch.trim());
      setHostPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [hostSearch]);

  useEffect(() => {
    if (activeTab !== 'hypervisor') return;
    let cancelled = false;
    setLoading(true);
    api
      .getTopologyHosts({ q: hostQuery, page: hostPage, limit: HOSTS_PER_PAGE })
      .then(res => {
        if (cancelled) return;
        setHostGroups(res.items);
        setHostTotalPages(res.total_pages);
        setTotalHosts(res.total_hosts);
        setTotalVms(res.total_vms);
      })
      .catch(err => console.error('Failed to load topology hosts:', err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, hostQuery, hostPage]);

  // The other views group the full inventory in the browser; load it only when needed.
  useEffect(() => {
    if (activeTab === 'hypervisor' || servers.length > 0) return;
    let cancelled = false;
    setLoading(true);
    api
      .getServers({ limit: 100000, sort_by: 'host' })
      .then(res => {
        if (!cancelled) setServers(res.items);
      })
      .catch(err => console.error('Failed to load servers for infra map:', err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, servers.length]);

  const { datacenterMap, networkMap, buMap } = useMemo(() => {
    // Group by Datacenter, then Host
    const datacenterMap = new Map<string, Map<string, ServerRecord[]>>();
    // Group by Network
    const networkMap = new Map<string, ServerRecord[]>();
    // Group by Business Unit
    const buMap = new Map<string, ServerRecord[]>();

    servers.forEach(s => {
      const dc = s.datacenter || 'Unknown Datacenter';
      const host = s.host || 'Unknown Host';
      if (!datacenterMap.has(dc)) datacenterMap.set(dc, new Map());
      const dcHosts = datacenterMap.get(dc)!;
      if (!dcHosts.has(host)) dcHosts.set(host, []);
      dcHosts.get(host)!.push(s);

      [s.network_1, s.network_2, s.network_3].filter(Boolean).forEach(net => {
        if (!networkMap.has(net)) networkMap.set(net, []);
        if (!networkMap.get(net)!.some(existing => existing.id === s.id)) {
          networkMap.get(net)!.push(s);
        }
      });

      const bu = s.business_unit || 'Unassigned';
      if (!buMap.has(bu)) buMap.set(bu, []);
      buMap.get(bu)!.push(s);
    });

    return { datacenterMap, networkMap, buMap };
  }, [servers]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl soc-glass-panel">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <NetIcon className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-xl font-extrabold text-white tracking-tight font-sans">
              Infrastructure Topology Map
            </h1>
            <p className="text-xs text-slate-400">
              Technical mapping of physical datacenters, ESXi hypervisors, hosted VMs, and shared network segments.
            </p>
          </div>
        </div>

        {/* View Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-white/5 border border-white/10 text-xs font-mono">
          {[
            { id: 'hypervisor', label: 'Hosts' },
            { id: 'datacenter', label: 'Datacenters' },
            { id: 'network', label: 'Networks & VLANs' },
            { id: 'business_unit', label: 'BU Infrastructure' },
          ].map(view => (
            <button
              key={view.id}
              onClick={() => setActiveTab(view.id as any)}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                activeTab === view.id
                  ? 'bg-blue-600 text-white font-medium shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {view.label}
            </button>
          ))}
        </div>
      </div>

      {loading && (activeTab !== 'hypervisor' || hostGroups.length === 0) ? (
        <div className="p-12 text-center text-xs font-mono text-slate-400">
          Mapping infrastructure relationships...
        </div>
      ) : (
        <>
          {/* VIEW 1: HOST VIEW — one card per value of the Host field */}
          {activeTab === 'hypervisor' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="text-xs font-mono text-slate-400">
                  {totalHosts} Hosts{hostQuery ? ' matching' : ''} • {totalVms} Virtual Machines in total
                  <span className="ml-3 text-amber-400">★ Co-hosting highlighted for multi-tenant risk review</span>
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={hostSearch}
                    onChange={e => setHostSearch(e.target.value)}
                    placeholder="Find host..."
                    className="pl-8 pr-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs font-mono text-white placeholder:text-slate-500 w-56"
                  />
                </div>
              </div>

              {hostGroups.length === 0 ? (
                <div className="p-8 text-center text-xs font-mono text-slate-400">No hosts match.</div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {hostGroups.map(group => (
                    <HostCard key={group.host} group={group} onSelectServer={onSelectServer} />
                  ))}
                </div>
              )}

              {hostTotalPages > 1 && (
                <div className="flex items-center justify-center gap-3 text-xs font-mono text-slate-300">
                  <button
                    disabled={hostPage <= 1}
                    onClick={() => setHostPage(p => p - 1)}
                    className="px-3 py-1 rounded bg-white/5 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                  >
                    Prev
                  </button>
                  <span>
                    Page {hostPage} of {hostTotalPages}
                  </span>
                  <button
                    disabled={hostPage >= hostTotalPages}
                    onClick={() => setHostPage(p => p + 1)}
                    className="px-3 py-1 rounded bg-white/5 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          )}

          {/* VIEW 2: DATACENTER VIEW */}
          {activeTab === 'datacenter' && (
            <div className="space-y-6">
              {Array.from(datacenterMap.entries()).map(([dcName, hosts]) => (
                <div key={dcName} className="p-5 rounded-xl soc-glass-panel border border-white/10 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Database className="w-5 h-5 text-cyan-400" />
                      <div>
                        <h2 className="text-base font-bold text-white font-mono">{dcName}</h2>
                        <p className="text-xs text-slate-400">
                          {hosts.size} Hosts • {Array.from(hosts.values()).flat().length} Provisioned Nodes
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {Array.from(hosts.entries()).map(([host, vms]) => (
                      <div key={host} className="p-3.5 rounded-lg bg-white/[0.02] border border-white/5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-white truncate">{host}</span>
                          <span className="text-[10px] font-mono text-cyan-300 bg-cyan-500/10 px-1.5 py-0.5 rounded shrink-0">
                            {vms.length} VMs
                          </span>
                        </div>
                        <PagedList
                          items={vms}
                          className="text-[11px] font-mono text-slate-400 space-y-0.5"
                          render={v => (
                            <div
                              key={v.id}
                              onClick={() => onSelectServer(v.id)}
                              className="hover:text-blue-300 cursor-pointer flex justify-between"
                            >
                              <span>{v.vm}</span>
                              <span className="text-slate-500">{v.primary_ip_address}</span>
                            </div>
                          )}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* VIEW 3: NETWORK & VLAN VIEW */}
          {activeTab === 'network' && (
            <div className="space-y-4">
              <div className="text-xs font-mono text-slate-400">
                {networkMap.size} Distinct Network Segments / VLAN Interfaces
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from(networkMap.entries()).map(([netName, vms]) => {
                  const bus = Array.from(new Set(vms.map(v => v.business_unit).filter(Boolean)));
                  const isSharedNet = vms.length > 1;

                  return (
                    <div
                      key={netName}
                      className={`p-4 rounded-xl soc-glass-panel border space-y-3 ${
                        isSharedNet ? 'border-cyan-500/30' : 'border-white/10'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <Share2 className="w-3.5 h-3.5 text-cyan-400" />
                            <h3 className="font-mono text-xs font-bold text-white">{netName}</h3>
                          </div>
                          <span className="text-[10px] font-mono text-slate-400 mt-0.5 block">
                            {vms.length} Attached Systems
                          </span>
                        </div>

                        {bus.length > 1 && (
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300">
                            {bus.length} BUs
                          </span>
                        )}
                      </div>

                      <div className="pt-2 border-t border-white/5 font-mono text-xs">
                        <PagedList
                          items={vms}
                          className="space-y-1.5"
                          render={v => (
                            <div
                              key={v.id}
                              onClick={() => onSelectServer(v.id)}
                              className="p-1.5 rounded bg-white/[0.02] hover:bg-white/[0.06] cursor-pointer flex justify-between items-center"
                            >
                              <span className="text-slate-200">{v.vm}</span>
                              <span className="text-cyan-400 text-[10px]">{v.primary_ip_address}</span>
                            </div>
                          )}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* VIEW 4: BU INFRASTRUCTURE VIEW */}
          {activeTab === 'business_unit' && (
            <div className="space-y-4">
              {Array.from(buMap.entries()).map(([buName, vms]) => (
                <div key={buName} className="p-4 rounded-xl soc-glass-panel border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-purple-400" />
                      <h3 className="text-sm font-bold text-white">{buName}</h3>
                    </div>
                    <button
                      onClick={() => onFilterInventory({ business_unit: buName })}
                      className="text-xs text-blue-400 hover:text-blue-300 font-mono"
                    >
                      Filter Table ({vms.length}) →
                    </button>
                  </div>

                  <PagedList
                    items={vms}
                    className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2 text-xs font-mono"
                    render={v => (
                      <div
                        key={v.id}
                        onClick={() => onSelectServer(v.id)}
                        className="p-2 rounded bg-white/[0.02] border border-white/5 hover:border-purple-400/30 cursor-pointer"
                      >
                        <div className="text-white font-medium truncate">{v.host}</div>
                        <div className="text-slate-400 text-[10px] truncate">
                          {v.vm} • {v.primary_ip_address}
                        </div>
                      </div>
                    )}
                  />
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
