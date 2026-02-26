import { ChakraProvider } from "@chakra-ui/react"
import sitecoreTheme, { toastOptions } from "@sitecore/blok-theme"
import { BrowserRouter as Router, Routes, Route } from "react-router-dom"
import ContentTransferWizard from "./contentTransfer"

export default function App() {
  return (
    <>
      <ChakraProvider theme={sitecoreTheme} toastOptions={toastOptions}>
        <Router>
          <Routes>
            {/* Dashboard as the main entry point */}
            <Route path="/" element={<ContentTransferWizard />} />
          </Routes>
        </Router>
      </ChakraProvider>
    </>
  )
}
