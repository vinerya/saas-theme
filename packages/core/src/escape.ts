export function escapeTemplateLiteral(str: string): string {
  return str.replace(/`/g, '\`').replace(/\${/g, '\${');
}
