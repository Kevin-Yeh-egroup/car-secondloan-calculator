import { CarLoanCalculator } from "@/components/car-loan-calculator"

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <header className="text-center mb-8">
            <h1 className="text-4xl font-bold text-foreground mb-2 text-balance">二胎車貸計算器</h1>
            <p className="text-lg text-muted-foreground text-pretty">專業的貸款試算工具，幫助您做出明智的財務決策</p>
          </header>
          <CarLoanCalculator />
        </div>
      </div>
    </main>
  )
}
