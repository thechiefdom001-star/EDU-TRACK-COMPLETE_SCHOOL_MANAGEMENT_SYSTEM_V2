import { useEffect, useRef } from 'react'

function App() {
  const frame = useRef<HTMLIFrameElement>(null)
  useEffect(() => { if (frame.current) frame.current.title = 'EduTrack school workspace, fee accounts, library and transport' }, [])
  return <iframe ref={frame} src="./index.html" style={{ border: 0, width: '100%', height: '100dvh' }} />
}

export default App
