import * as Dialog from "@radix-ui/react-dialog";
import { useRef } from "react";
import {
  ArrowRight,
  BookOpen,
  Clapperboard,
  FileText,
  Footprints,
  MapPin,
  Smartphone,
  X,
} from "lucide-react";
import portrait from "@/assets/portrait.jpg";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./welcome.css";

type Props = { onExplore: () => void; onTour: () => void; onResume: () => void };

export function CityWelcome({ onExplore, onTour, onResume }: Props) {
  const start = useRef<HTMLButtonElement>(null);
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onExplore();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="welcome-shade" />
        <Dialog.Content
          className="city-welcome"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            start.current?.focus({ preventScroll: true });
          }}
        >
          <div className="welcome-host">
            <img src={portrait} width="48" height="48" alt="" />
            <span>
              Christian Ortel<small>Data &amp; Analytics</small>
            </span>
            <ThemeToggle />
            <Dialog.Close aria-label="Skip introduction" title="Skip introduction">
              <X size={21} />
            </Dialog.Close>
          </div>
          <Dialog.Title>
            <span>Welcome to</span> Ortel <em>City</em>
          </Dialog.Title>
          <Dialog.Description>
            Explore my work in 3D. Visit the bank for analytics, try a project at Code Studio or
            head to the arcade.
          </Dialog.Description>
          <ul>
            <li>
              <Footprints />
              <span className="welcome-keys">
                Move with WASD or the arrow keys. Drag to look around.
              </span>
              <span className="welcome-touch">
                Tap the street or use the joystick to move. Drag to look around.
              </span>
            </li>
            <li>
              <MapPin />
              <span className="welcome-keys">Click a place pin or press E at a door to enter.</span>
              <span className="welcome-touch">Tap a place pin to go inside.</span>
            </li>
            <li>
              <Smartphone />
              <span className="welcome-keys">Press P for the map, missions and my résumé.</span>
              <span className="welcome-touch">
                Tap the phone for the map, missions and my résumé.
              </span>
            </li>
          </ul>
          <button ref={start} className="welcome-start" onClick={onExplore}>
            Explore the city <ArrowRight size={19} />
          </button>
          <a href="/portfolio" className="classic-link">
            <BookOpen size={18} /> View classic portfolio
          </a>
          <div className="welcome-options">
            <button onClick={onTour}>
              <Clapperboard size={18} />
              Guided tour
            </button>
            <button onClick={onResume}>
              <FileText size={18} />
              View résumé
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
