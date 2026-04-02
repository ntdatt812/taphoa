export function downloadExcel(endpoint: string, filename: string) {
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('access_token')
      : null;
  const baseUrl =
    process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
  const url = `${baseUrl}${endpoint}`;

  fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
    .then((res) => {
      if (!res.ok) throw new Error('Export failed');
      return res.blob();
    })
    .then((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${filename}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(a.href);
    });
}
