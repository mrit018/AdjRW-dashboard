// =============================================================================
// BMS Session KPI Dashboard - Financial & AdjRW Analytics Page
// =============================================================================

import { useState, useCallback, useMemo } from 'react'
import {
  TrendingUp,
  DollarSign,
  Activity,
  Calendar,
  ChevronRight,
  RefreshCw,
  Info,
  Layers,
  Building2,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { DateRangePicker } from '@/components/dashboard/DateRangePicker'
import { useBmsSessionContext } from '@/contexts/BmsSessionContext'
import { useQuery } from '@/hooks/useQuery'
import {
  getFinancialSummary,
  getAdjRwTrend,
  getDepartmentFinancials,
} from '@/services/kpiService'
import { formatDate } from '@/utils/dateUtils'
import { cn } from '@/lib/utils'

/** Format currency values in Baht */
function formatCurrency(value: number): string {
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    maximumFractionDigits: 0,
  }).format(value)
}

/** Format numeric values with decimals */
function formatNumber(value: number, decimals = 2): string {
  return new Intl.NumberFormat('th-TH', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

export default function FinancialAnalytics() {
  const { session, connectionConfig } = useBmsSessionContext()
  
  // Date range state - default to current month
  const now = new Date()
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)
  const [dateRange, setDateRange] = useState({
    from: firstDay,
    to: now,
  })

  const startDate = formatDate(dateRange.from)
  const endDate = formatDate(dateRange.to)
  const isConnected = connectionConfig !== null && session !== null

  // ---------------------------------------------------------------------------
  // Data queries
  // ---------------------------------------------------------------------------

  const summaryFn = useCallback(
    () => getFinancialSummary(connectionConfig!, session!.databaseType, startDate, endDate),
    [connectionConfig, session, startDate, endDate],
  )
  const {
    data: summary,
    isLoading: isSummaryLoading,
    refetch: refetchSummary,
  } = useQuery({
    queryFn: summaryFn,
    enabled: isConnected,
  })

  const trendFn = useCallback(
    () => getAdjRwTrend(connectionConfig!, session!.databaseType, startDate, endDate),
    [connectionConfig, session, startDate, endDate],
  )
  const {
    data: trend,
    isLoading: isTrendLoading,
    refetch: refetchTrend,
  } = useQuery({
    queryFn: trendFn,
    enabled: isConnected,
  })

  const deptFn = useCallback(
    () => getDepartmentFinancials(connectionConfig!, session!.databaseType, startDate, endDate),
    [connectionConfig, session, startDate, endDate],
  )
  const {
    data: departments,
    isLoading: isDeptLoading,
    refetch: refetchDept,
  } = useQuery({
    queryFn: deptFn,
    enabled: isConnected,
  })

  const handleRefresh = () => {
    refetchSummary()
    refetchTrend()
    refetchDept()
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div className="flex flex-col gap-6">
      {/* Header section */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">การวิเคราะห์ AdjRW และยอดเงิน</h1>
          <p className="text-sm text-muted-foreground">
            ข้อมูลจาก HOSxP และระบบ Pre-audit AI สำหรับผู้ป่วยใน (IPD)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DateRangePicker
            startDate={startDate}
            endDate={endDate}
            onRangeChange={(start, end) => {
              setDateRange({ from: new Date(start), to: new Date(end) })
            }}
          />
          <Button variant="outline" size="icon" onClick={handleRefresh}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Main KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* AdjRW Card */}
        <Card className="overflow-hidden border-l-4 border-l-blue-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              ค่า AdjRW รวม
            </CardTitle>
            <Activity className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            {isSummaryLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="flex flex-col">
                <span className="text-2xl font-bold">{formatNumber(summary?.totalAdjRw ?? 0)}</span>
                <span className="text-xs text-muted-foreground mt-1">
                  เฉลี่ย {formatNumber(summary?.avgAdjRwPerCase ?? 0)} ต่อเคส
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* IPD Case Count Card */}
        <Card className="overflow-hidden border-l-4 border-l-indigo-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              จำนวนเคส IPD
            </CardTitle>
            <Layers className="h-4 w-4 text-indigo-500" />
          </CardHeader>
          <CardContent>
            {isSummaryLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="flex flex-col">
                <span className="text-2xl font-bold">{summary?.ipdCount?.toLocaleString() ?? 0}</span>
                <span className="text-xs text-muted-foreground mt-1">
                  เคสที่จำหน่ายแล้ว (Discharged)
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Actual Claim Card */}
        <Card className="overflow-hidden border-l-4 border-l-emerald-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              ยอดเงินเบิกได้จริง
            </CardTitle>
            <DollarSign className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            {isSummaryLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="flex flex-col">
                <span className="text-2xl font-bold text-emerald-600">
                  {formatCurrency(summary?.actualClaimAmount ?? 0)}
                </span>
                <span className="text-xs text-muted-foreground mt-1">
                  ข้อมูลจาก HOSxP Database
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Estimated Amount (AI + HOSxP) Card */}
        <Card className="overflow-hidden border-l-4 border-l-amber-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              ยอดเงินประมาณการ
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            {isSummaryLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="flex flex-col">
                <span className="text-2xl font-bold text-amber-600">
                  {formatCurrency(summary?.estimatedAmount ?? 0)}
                </span>
                <span className="text-xs text-amber-500 font-medium flex items-center gap-1 mt-1">
                  <Info className="h-3 w-3" />
                  HOSxP + Pre-audit AI
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* AdjRW Trend Chart */}
        <Card>
          <CardHeader>
            <CardTitle>แนวโน้ม AdjRW รายวัน</CardTitle>
            <CardDescription>การเปลี่ยนแปลงของค่า AdjRW ตามวันที่จำหน่าย</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              {isTrendLoading ? (
                <Skeleton className="h-full w-full" />
              ) : trend && trend.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trend}>
                    <defs>
                      <linearGradient id="colorAdjRw" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="date" 
                      tick={{ fontSize: 11 }}
                      tickFormatter={(val) => {
                        const d = new Date(val)
                        return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })
                      }}
                    />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip 
                      formatter={(value: number) => [formatNumber(value), 'AdjRW']}
                      labelFormatter={(label) => `วันที่จำหน่าย: ${label}`}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="adjRw" 
                      stroke="#3b82f6" 
                      fillOpacity={1} 
                      fill="url(#colorAdjRw)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-muted-foreground">ไม่มีข้อมูล</div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Claim Amount Comparison Chart */}
        <Card>
          <CardHeader>
            <CardTitle>เปรียบเทียบยอดเงิน</CardTitle>
            <CardDescription>ยอดเงินเบิกได้จริง vs ยอดประมาณการ</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              {isTrendLoading ? (
                <Skeleton className="h-full w-full" />
              ) : trend && trend.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trend}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="date" 
                      tick={{ fontSize: 11 }}
                      tickFormatter={(val) => {
                        const d = new Date(val)
                        return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })
                      }}
                    />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip 
                      formatter={(value: number) => [formatCurrency(value), '']}
                      labelFormatter={(label) => `วันที่จำหน่าย: ${label}`}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                    <Bar name="เบิกได้จริง" dataKey="claimAmount" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar name="ประมาณการ" dataKey="estimatedAmount" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-muted-foreground">ไม่มีข้อมูล</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Ward breakdown table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>ประสิทธิภาพแยกตามวอร์ด (Ward)</CardTitle>
            <CardDescription>ตารางแสดงค่า AdjRW และยอดเงินตามตึกผู้ป่วย</CardDescription>
          </div>
          <Building2 className="h-5 w-5 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="relative w-full overflow-auto">
            <table className="w-full caption-bottom text-sm">
              <thead>
                <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">ชื่อวอร์ด</th>
                  <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">จำนวนเคส</th>
                  <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">AdjRW รวม</th>
                  <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">เฉลี่ย AdjRW</th>
                  <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">ยอดเงินเบิกได้จริง</th>
                </tr>
              </thead>
              <tbody className="[&_tr:last-child]:border-0">
                {isDeptLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i} className="border-b">
                      <td className="p-4"><Skeleton className="h-4 w-32" /></td>
                      <td className="p-4 text-right"><Skeleton className="ml-auto h-4 w-12" /></td>
                      <td className="p-4 text-right"><Skeleton className="ml-auto h-4 w-16" /></td>
                      <td className="p-4 text-right"><Skeleton className="ml-auto h-4 w-16" /></td>
                      <td className="p-4 text-right"><Skeleton className="ml-auto h-4 w-24" /></td>
                    </tr>
                  ))
                ) : departments && departments.length > 0 ? (
                  departments.map((dept) => (
                    <tr key={dept.departmentCode} className="border-b transition-colors hover:bg-muted/50">
                      <td className="p-4 font-medium">{dept.departmentName}</td>
                      <td className="p-4 text-right">{dept.caseCount.toLocaleString()}</td>
                      <td className="p-4 text-right font-mono">{formatNumber(dept.adjRw)}</td>
                      <td className="p-4 text-right">
                        <Badge variant="secondary" className="font-mono">
                          {formatNumber(dept.adjRw / dept.caseCount)}
                        </Badge>
                      </td>
                      <td className="p-4 text-right text-emerald-600 font-medium">
                        {formatCurrency(dept.claimAmount)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-muted-foreground">
                      ไม่พบข้อมูลในช่วงวันที่เลือก
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
