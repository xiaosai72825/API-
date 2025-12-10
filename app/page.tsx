import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Image as ImageIcon, Video, Wand2 } from "lucide-react";
import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="container mx-auto py-6 px-4 flex justify-between items-center">
        <div className="font-bold text-2xl tracking-tight">AI Studio</div>
        <nav>
          <Link href="/login">
            <Button variant="ghost">Login</Button>
          </Link>
        </nav>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 py-20 bg-gradient-to-b from-background to-secondary/20">
        <div className="max-w-3xl space-y-6">
          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
            AI Creative Studio for Southeast Asia
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Generate stunning visuals and videos for your e-commerce and social media campaigns in minutes.
          </p>
          <div className="pt-4">
            <Link href="/dashboard/create">
              <Button size="lg" className="text-lg px-8 py-6 h-auto cursor-pointer">
                Start Creating
              </Button>
            </Link>
          </div>
        </div>

        {/* Features Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-6xl mt-24 px-4">
          <FeatureCard 
            icon={<ImageIcon className="w-10 h-10 mb-4 text-blue-400" />}
            title="Text to Image"
            description="Turn your descriptions into high-quality images for product showcases."
          />
          <FeatureCard 
            icon={<Video className="w-10 h-10 mb-4 text-purple-400" />}
            title="Image to Video"
            description="Animate your static images into engaging short videos for TikTok."
          />
          <FeatureCard 
            icon={<Wand2 className="w-10 h-10 mb-4 text-emerald-400" />}
            title="Product Enhancer"
            description="Professional grade product photo enhancement and background generation."
          />
        </div>
      </main>
      
      <footer className="py-8 text-center text-muted-foreground text-sm">
        © 2024 AI Creative Studio. All rights reserved.
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <Card className="bg-card/50 backdrop-blur-sm border-white/10 hover:bg-card/80 transition-colors">
      <CardHeader>
        <div className="flex justify-center md:justify-start">
          {icon}
        </div>
        <CardTitle className="text-xl">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <CardDescription className="text-base">
          {description}
        </CardDescription>
      </CardContent>
    </Card>
  );
}
