import { useToast } from "@/hooks/use-toast";

/** Preserve each document type’s download endpoint and file extension. */
export function useDocumentDownloads() {
  const { toast } = useToast();

  async function downloadFile(url: string, fileName: string) {
    try {
      const resp = await fetch(url, { credentials: "include" });
      if (!resp.ok) {
        let errMsg = `Server error ${resp.status}`;
        try {
          const j = await resp.json();
          errMsg = j?.error ?? errMsg;
        } catch {
          /* ignore */
        }
        toast({
          title: "Download failed",
          description: errMsg,
          variant: "destructive",
        });
        return;
      }
      const blob = await resp.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(objUrl);
    } catch {
      toast({
        title: "Download failed",
        description: "Network error — please try again.",
        variant: "destructive",
      });
    }
  }

  function handleDownload(docId: number, fileName: string) {
    downloadFile(`/api/surepass/document/${docId}/download`, fileName);
  }

  function handleDownloadCommCibil(docId: number, fileName: string) {
    downloadFile(`/api/finpass/commercial-cibil/${docId}/download`, fileName);
  }

  function handleDownloadBankStatement(docId: number, fileName: string) {
    downloadFile(`/api/finpass/document/${docId}/download`, fileName);
  }

  function handleDownloadJson(docId: number, baseName?: string) {
    const fileName =
      (baseName ?? "bank_statement").replace(/\.pdf$/i, "") + "_report.json";
    downloadFile(`/api/finpass/document/${docId}/download-json`, fileName);
  }

  function handleDownloadBsaResult(docId: number, baseName?: string) {
    const fileName = baseName?.endsWith(".xlsx")
      ? baseName
      : "Bank_Analysis.xlsx";
    downloadFile(
      `/api/finpass/bsa/document/${docId}/download-result`,
      fileName,
    );
  }

  return {
    handleDownload,
    handleDownloadCommCibil,
    handleDownloadBankStatement,
    handleDownloadJson,
    handleDownloadBsaResult,
  };
}
