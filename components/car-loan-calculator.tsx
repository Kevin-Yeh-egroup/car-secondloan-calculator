"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { Calculator, Download, Info } from "lucide-react"

interface LoanInputs {
  loanAmount: string
  annualRate: string
  tenorMonths: string
  upfrontFees: string
  refiPayoffAmount: string
  monthlyFee: string
  includeRefiAsCost: boolean
}

interface LoanResults {
  monthlyPayment: number
  totalPaid: number
  totalInterest: number
  totalCost: number
  netProceeds: number
  totalCostRate: number
  apr: number
  isValid: boolean
  errorMessage?: string
}

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat("zh-TW", {
    style: "currency",
    currency: "TWD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

const formatPercentage = (rate: number): string => {
  return `${rate.toFixed(2)}%`
}

const removeLeadingZeros = (value: string): string => {
  if (value === "" || value === "0") return value
  if (value.includes(".")) {
    const [integer, decimal] = value.split(".")
    return `${Number.parseInt(integer, 10) || 0}.${decimal}`
  }
  return `${Number.parseInt(value, 10) || 0}`
}

export function CarLoanCalculator() {
  const [inputs, setInputs] = useState<LoanInputs>({
    loanAmount: "",
    annualRate: "",
    tenorMonths: "",
    upfrontFees: "",
    refiPayoffAmount: "",
    monthlyFee: "",
    includeRefiAsCost: false,
  })

  const [results, setResults] = useState<LoanResults>({
    monthlyPayment: 0,
    totalPaid: 0,
    totalInterest: 0,
    totalCost: 0,
    netProceeds: 0,
    totalCostRate: 0,
    apr: 0,
    isValid: false,
  })

  const calculateLoan = (inputData: LoanInputs): LoanResults => {
    try {
      const loanAmount = Number.parseFloat(inputData.loanAmount) || 0
      const annualRate = Number.parseFloat(inputData.annualRate) || 0
      const tenorMonths = Number.parseInt(inputData.tenorMonths) || 0
      const upfrontFees = Number.parseFloat(inputData.upfrontFees) || 0
      const refiPayoffAmount = Number.parseFloat(inputData.refiPayoffAmount) || 0
      const monthlyFee = Number.parseFloat(inputData.monthlyFee) || 0

      // Validation
      if (tenorMonths < 1) {
        return { ...results, isValid: false, errorMessage: "期數必須大於等於 1 個月" }
      }

      if (tenorMonths > 600) {
        return { ...results, isValid: false, errorMessage: "期數過長，請檢查輸入" }
      }

      if (loanAmount <= 0) {
        return { ...results, isValid: false, errorMessage: "借款總額必須大於 0" }
      }

      const netProceeds = loanAmount - upfrontFees - refiPayoffAmount
      if (netProceeds <= 0) {
        return { ...results, isValid: false, errorMessage: "實拿金額 ≤ 0，請檢查費用或代償金額" }
      }

      // Calculate monthly payment
      const monthlyRate = annualRate / 100 / 12
      let baseMonthlyPayment: number

      if (monthlyRate === 0) {
        baseMonthlyPayment = loanAmount / tenorMonths
      } else {
        const factor = Math.pow(1 + monthlyRate, tenorMonths)
        baseMonthlyPayment = (loanAmount * monthlyRate * factor) / (factor - 1)
      }

      const monthlyPayment = baseMonthlyPayment + monthlyFee
      const totalPaid = monthlyPayment * tenorMonths
      const totalInterest = totalPaid - loanAmount

      // Calculate total cost
      const totalCost = inputData.includeRefiAsCost
        ? totalInterest + upfrontFees + refiPayoffAmount
        : totalInterest + upfrontFees

      if (totalCost < 0) {
        return { ...results, isValid: false, errorMessage: "總成本為負值，請檢查輸入" }
      }

      const totalCostRate = totalCost / netProceeds
      const apr = (totalCostRate / tenorMonths) * 12

      return {
        monthlyPayment,
        totalPaid,
        totalInterest,
        totalCost,
        netProceeds,
        totalCostRate: totalCostRate * 100,
        apr: apr * 100,
        isValid: true,
      }
    } catch (error) {
      return { ...results, isValid: false, errorMessage: "計算發生錯誤，請檢查輸入" }
    }
  }

  useEffect(() => {
    const newResults = calculateLoan(inputs)
    setResults(newResults)
  }, [inputs])

  const handleInputChange = (field: keyof LoanInputs, value: string | boolean) => {
    if (typeof value === "string") {
      value = removeLeadingZeros(value)
    }
    setInputs((prev) => ({ ...prev, [field]: value }))
  }

  const exportToCsv = () => {
    const csvData = [
      ["項目", "數值"],
      ["借款總額", inputs.loanAmount],
      ["年利率(%)", inputs.annualRate],
      ["期數(月)", inputs.tenorMonths],
      ["一次性費用", inputs.upfrontFees],
      ["原本車貸", inputs.refiPayoffAmount],
      ["每月固定費用", inputs.monthlyFee],
      ["將原本車貸納入成本", inputs.includeRefiAsCost ? "是" : "否"],
      ["", ""],
      ["計算結果", ""],
      ["每月還款金額", results.monthlyPayment.toFixed(0)],
      ["總繳金額", results.totalPaid.toFixed(0)],
      ["總利息", results.totalInterest.toFixed(0)],
      ["總成本", results.totalCost.toFixed(0)],
      ["實拿總額", results.netProceeds.toFixed(0)],
      ["總費用率(%)", results.totalCostRate.toFixed(2)],
      ["總費用年百分率(APR)(%)", results.apr.toFixed(2)],
    ]

    const csvContent = csvData.map((row) => row.join(",")).join("\n")
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = "二胎車貸計算結果.csv"
    link.click()
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <InputSection inputs={inputs} onInputChange={handleInputChange} />
        <ResultsSection results={results} onExport={exportToCsv} />
      </div>

      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          本工具之 APR 係以「總費用率年化」計算，與 IRR 定義不同。計算結果僅供參考，實際條件請以金融機構為準。
        </AlertDescription>
      </Alert>
    </div>
  )
}

interface InputSectionProps {
  inputs: LoanInputs
  onInputChange: (field: keyof LoanInputs, value: string | boolean) => void
}

function InputSection({ inputs, onInputChange }: InputSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calculator className="h-5 w-5" />
          貸款條件設定
        </CardTitle>
        <CardDescription>請輸入您的貸款條件，系統將即時計算結果</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4">
          <div className="space-y-2">
            <Label htmlFor="loanAmount">借款總額（元）*</Label>
            <Input
              id="loanAmount"
              type="number"
              placeholder="300000"
              value={inputs.loanAmount}
              onChange={(e) => onInputChange("loanAmount", e.target.value)}
              className="text-right"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="annualRate">年利率（%）*</Label>
            <Input
              id="annualRate"
              type="number"
              step="0.01"
              placeholder="10.00"
              value={inputs.annualRate}
              onChange={(e) => onInputChange("annualRate", e.target.value)}
              className="text-right"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="tenorMonths">期數（月）*</Label>
            <Input
              id="tenorMonths"
              type="number"
              placeholder="36"
              value={inputs.tenorMonths}
              onChange={(e) => onInputChange("tenorMonths", e.target.value)}
              className="text-right"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="upfrontFees">一次性費用總額（元）</Label>
            <Input
              id="upfrontFees"
              type="number"
              placeholder="8000"
              value={inputs.upfrontFees}
              onChange={(e) => onInputChange("upfrontFees", e.target.value)}
              className="text-right"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="refiPayoffAmount">原本車貸（元）</Label>
            <Input
              id="refiPayoffAmount"
              type="number"
              placeholder=""
              value={inputs.refiPayoffAmount}
              onChange={(e) => onInputChange("refiPayoffAmount", e.target.value)}
              className="text-right"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="monthlyFee">每月其他固定費用（元）</Label>
            <Input
              id="monthlyFee"
              type="number"
              placeholder="0"
              value={inputs.monthlyFee}
              onChange={(e) => onInputChange("monthlyFee", e.target.value)}
              className="text-right"
            />
          </div>

          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="space-y-1">
              <Label htmlFor="includeRefiAsCost">是否將「原本車貸」納入成本？</Label>
              <p className="text-sm text-muted-foreground">開啟後，原本車貸金額會計入總成本計算</p>
            </div>
            <Switch
              id="includeRefiAsCost"
              checked={inputs.includeRefiAsCost}
              onCheckedChange={(checked) => onInputChange("includeRefiAsCost", checked)}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

interface ResultsSectionProps {
  results: LoanResults
  onExport: () => void
}

function ResultsSection({ results, onExport }: ResultsSectionProps) {
  if (!results.isValid) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>計算結果</CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertDescription>{results.errorMessage || "請檢查輸入條件"}</AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>計算結果</CardTitle>
        <CardDescription>根據您的條件計算出的貸款詳情</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4">
          <div className="p-4 bg-primary/5 rounded-lg border border-primary/20">
            <div className="text-sm text-muted-foreground">每月還款金額</div>
            <div className="text-2xl font-bold text-primary">{formatCurrency(results.monthlyPayment)}</div>
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-muted-foreground">總繳金額</div>
              <div className="text-lg font-semibold">{formatCurrency(results.totalPaid)}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">總利息</div>
              <div className="text-lg font-semibold">{formatCurrency(results.totalInterest)}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-muted-foreground">總成本</div>
              <div className="text-lg font-semibold">{formatCurrency(results.totalCost)}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">實拿總額</div>
              <div className="text-lg font-semibold text-secondary">{formatCurrency(results.netProceeds)}</div>
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-muted-foreground">總費用率</div>
              <div className="text-lg font-semibold">{formatPercentage(results.totalCostRate)}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">總費用年百分率 (APR)</div>
              <div className="text-lg font-semibold text-accent">{formatPercentage(results.apr)}</div>
            </div>
          </div>

          <Button onClick={onExport} variant="outline" className="w-full mt-4 bg-transparent">
            <Download className="h-4 w-4 mr-2" />
            匯出 CSV 報告
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
