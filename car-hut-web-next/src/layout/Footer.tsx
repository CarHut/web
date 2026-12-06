import { Link } from 'react-router-dom'
import logo from '../assets/images/carhut_logo.png'
import github from '../assets/images/media/github.png'
import linkedin from '../assets/images/media/linkedin.png'
import { paths } from '../routes/paths'

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-6 px-4 py-8 sm:flex-row sm:justify-between sm:px-6 lg:px-8">
        <Link to={paths.main} className="flex items-center gap-2">
          <img src={logo} alt="" className="h-8 w-8" />
          <span className="text-lg font-bold">
            Car<span className="text-accent">Hut</span>
          </span>
        </Link>
        <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-muted">
          <li>Privacy Policy</li>
          <li>Legal</li>
          <li>Contact</li>
          <li>Cookies</li>
        </ul>
        <div className="flex items-center gap-4">
          <a href="https://linkedin.com/in/ján-kapraľ-147ab4259" aria-label="LinkedIn" className="opacity-80 transition hover:opacity-100">
            <img src={linkedin} alt="" className="h-6 w-6" />
          </a>
          <a href="https://github.com/JohnyKapo" aria-label="GitHub" className="opacity-80 transition hover:opacity-100">
            <img src={github} alt="" className="h-6 w-6" />
          </a>
        </div>
      </div>
      <p className="pb-6 text-center text-xs text-muted">Copyright © {CURRENT_YEAR} Ján Kapraľ</p>
    </footer>
  )
}
