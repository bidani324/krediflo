import { Link } from "wouter";
import { Compass, Home, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SeoHead } from "@/components/SeoHead";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] w-full flex items-center justify-center bg-background px-4 py-16">
      <SeoHead
        title="Page Not Found"
        description="The page you were looking for could not be found on Krediflo."
        path="/404"
      />
      <Card className="w-full max-w-lg border-border/60 shadow-lg text-center">
        <CardContent className="pt-10 pb-10 space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mx-auto">
            <Compass className="h-7 w-7 text-cyan-500" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-cyan-500 mb-2">Error 404</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">We couldn&apos;t find that page</h1>
            <p className="mt-2 text-sm text-muted-foreground max-w-sm mx-auto">
              The link may have moved or expired. Explore our loan products, calculators, or go back home.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link href="/">
              <Button className="gap-1.5 bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 font-semibold border-0">
                <Home className="w-4 h-4" /> Back to Home
              </Button>
            </Link>
            <Link href="/lending-partners">
              <Button variant="outline" className="gap-1.5">
                Lending Partners <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-muted-foreground pt-2">
            <Link href="/home-loan" className="hover:text-cyan-500">Home Loan</Link>
            <Link href="/lap" className="hover:text-cyan-500">LAP</Link>
            <Link href="/business-loan" className="hover:text-cyan-500">Business Loan</Link>
            <Link href="/personal-loan" className="hover:text-cyan-500">Personal Loan</Link>
            <Link href="/contact" className="hover:text-cyan-500">Contact</Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
