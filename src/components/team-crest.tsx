import { Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import Image from "next/image";

const teamCrests: Record<string, string> = {
  "Flamengo": "https://i.imgur.com/JV5waDa.png",
  "Palmeiras": "https://i.imgur.com/uhKqeNQ.png",
  "Botafogo": "https://i.imgur.com/7T3si02.png",
  "São Paulo": "https://i.imgur.com/2Zm5eJ5.png",
  "Internacional": "https://i.imgur.com/uYqtPy8.png",
  "Atlético-MG": "https://i.imgur.com/bbQbkYJ.png",
  "Atlético MG": "https://i.imgur.com/bbQbkYJ.png",
  "Atlético Mineiro": "https://i.imgur.com/bbQbkYJ.png",
  "CAM": "https://i.imgur.com/bbQbkYJ.png",
  "Cruzeiro": "https://i.imgur.com/3YScqkG.png",
  "Grêmio": "https://i.imgur.com/qaA2aCQ.png",
  "Vasco": "https://i.imgur.com/TzTUxXE.png",
  "Corinthians": "https://i.imgur.com/UMAX3vE.png",
  "Fluminense": "https://i.imgur.com/CITw7D3.png",
  "Bahia": "https://i.imgur.com/PWZacaP.png",
  "Fortaleza": "https://i.imgur.com/8BU78Q7.png",
  "Criciúma": "https://i.imgur.com/RMBOoC7.png",
  "Vitória": "https://i.imgur.com/NtoSUhj.png",
  "Juventude": "https://i.imgur.com/dieI3rH.png",
  "Cuiabá": "https://i.imgur.com/BwtmjHh.png",
  "Red Bull Bragantino": "https://i.imgur.com/IkLhfAA.png",
  "Bragantino": "https://i.imgur.com/IkLhfAA.png",
  "Athletico-PR": "https://i.imgur.com/aQ3Qp9n.png",
  "Atlético-GO": "https://i.imgur.com/wV1RWSn.png",
  "Santos": "https://i.postimg.cc/PrS7QGkR/Escudo-do-Santos-Futebol-Clube.png",
  "CAP": "https://i.imgur.com/9MHMoGv.png",
  "Estudiantes": "https://i.imgur.com/ejaLTel.png",
  "Cusco": "https://i.imgur.com/2UG0yV1.png",
  "Chapecoense": "https://i.imgur.com/OBdBxSJ.png",
  "Mirassol": "https://i.postimg.cc/N03qRTr7/Mirassol-Futebol-Clube-logo-(3-stars).png",
  "Remo": "https://i.imgur.com/xWyT2HI.png",
  "Independente del Valle": "https://i.imgur.com/iQQ32wC.png",
  "Independiente del Valle": "https://i.imgur.com/iQQ32wC.png",
  "Ind. del Valle (Ecu)": "https://i.imgur.com/iQQ32wC.png",
  "Ind. del Valle": "https://i.imgur.com/iQQ32wC.png",
  "Coritiba": "https://i.imgur.com/0YPgMw8.png",
  "Coritiba FC": "https://i.imgur.com/0YPgMw8.png",
  "Boavista": "/escudos/boavista.png",
  "Boavista-RJ": "/escudos/boavista.png",
  "Boavista SC": "/escudos/boavista.png",
};


const normalizedCrests = Object.fromEntries(
  Object.entries(teamCrests).map(([key, value]) => [
    key.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(),
    value
  ])
);

export function TeamCrest({ teamName, size = 'md' }: { teamName: string, size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' }) {
    const sizeClasses = {
        sm: 'h-6 w-6',
        md: 'h-8 w-8',
        lg: 'h-10 w-10',
        xl: 'h-16 w-16',
        '2xl': 'h-20 w-20'
    }

    const normalizedTeamName = teamName?.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const crestUrl = teamCrests[teamName] || (normalizedTeamName ? normalizedCrests[normalizedTeamName] : null);

    if (crestUrl) {
        return (
            <div className={cn("relative", sizeClasses[size])}>
                <Image
                    src={crestUrl}
                    alt={`${teamName} crest`}
                    fill
                    unoptimized
                    className="object-contain"
                />
            </div>
        )
    }
    
    return <Shield className={cn(sizeClasses[size], "text-muted-foreground")} />
}
