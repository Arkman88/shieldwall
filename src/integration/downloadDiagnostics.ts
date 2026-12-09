// Browser boundary; serialization is owned by diagnostics.
export const downloadDiagnostics = (report: unknown): void => {
 const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
 const url = URL.createObjectURL(blob)
 const a = document.createElement('a')

 a.href = url
 a.download = 'shieldwall-diagnostics-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json'
 a.click()
 URL.revokeObjectURL(url)
}
