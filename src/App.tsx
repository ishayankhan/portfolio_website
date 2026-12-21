import { useEffect, useState } from 'react'
import { ScrollTrigger } from './lib/gsap'
import { initScroll } from './lib/scroll'
import { Preloader } from './components/Preloader'
import { Cursor } from './components/Cursor'
import { Dock } from './components/Dock'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { Manifesto } from './components/Manifesto'
import { Services } from './components/Services'
import { Experience } from './components/Experience'
import { Stack } from './components/Stack'
import { Work } from './components/Work'
import { Footer } from './components/Footer'

export default function App() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const stop = initScroll()
    document.fonts.ready.then(() => ScrollTrigger.refresh())
    return stop
  }, [])

  return (
    <>
      <Preloader onDone={() => setReady(true)} />
      <Cursor />
      <Header ready={ready} />
      <Dock />
      <main>
        <Hero ready={ready} />
        <Manifesto />
        <Services />
        <Stack />
        <Experience />
        <Work />
      </main>
      <Footer />
      <div className="grain" aria-hidden />
    </>
  )
}
