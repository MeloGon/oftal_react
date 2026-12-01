import { DASHBOARD_PERIODS, type Branch, type DashboardPeriod } from '@/domain'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

const ALL_BRANCHES_VALUE = '__all__'

interface DashboardHeaderProps {
  readonly userName: string | null | undefined
  readonly scopeLabel: string
  readonly period: DashboardPeriod
  readonly onPeriodChange: (period: DashboardPeriod) => void
  readonly isAdmin: boolean
  readonly selectedBranch: string | null
  readonly branches: readonly Branch[]
  readonly onBranchChange: (branch: string | null) => void
}

/** Saludo según la hora de Lima (UTC-5): Buenos días / Buenas tardes / Buenas noches. */
function getLimaGreeting(fullName: string | null | undefined): string {
  const nowUtc = new Date()
  const limaHour = (nowUtc.getUTCHours() + 19) % 24
  const hello =
    limaHour >= 5 && limaHour < 12
      ? 'Buenos días'
      : limaHour >= 12 && limaHour < 19
        ? 'Buenas tardes'
        : 'Buenas noches'
  const firstName = (fullName ?? '').trim().split(/\s+/)[0] ?? ''
  return firstName ? `${hello}, ${firstName}` : hello
}

export function DashboardHeader({
  userName,
  scopeLabel,
  period,
  onPeriodChange,
  isAdmin,
  selectedBranch,
  branches,
  onBranchChange,
}: DashboardHeaderProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-0.5">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          {getLimaGreeting(userName)}
        </h2>
        <p className="text-sm text-muted-foreground">{scopeLabel}</p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        {/* Filtro de periodo: Hoy / 7 días / Mes (≈ Segmented<DashboardPeriod> en Flutter) */}
        <Tabs
          value={period}
          onValueChange={(value) => {
            if (value === 'today' || value === 'week' || value === 'month') {
              onPeriodChange(value)
            }
          }}
        >
          <TabsList aria-label="Periodo del resumen">
            {DASHBOARD_PERIODS.map((option) => (
              <TabsTrigger key={option.value} value={option.value}>
                {option.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Filtro de sucursal: solo admin o superior (el servidor ignora `p_branch` para los demás) */}
        {isAdmin && (
          <div className="w-52 space-y-1">
            <span className="block text-xs font-medium text-muted-foreground">Sucursal</span>
            <Select
              value={selectedBranch ?? ALL_BRANCHES_VALUE}
              onValueChange={(value) => onBranchChange(value === ALL_BRANCHES_VALUE ? null : value)}
            >
              <SelectTrigger aria-label="Filtrar por sucursal" className="w-full bg-card">
                <SelectValue placeholder="Todas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_BRANCHES_VALUE}>Todas</SelectItem>
                {branches.map((branch) => (
                  <SelectItem key={branch.id} value={branch.name}>
                    {branch.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
    </div>
  )
}
