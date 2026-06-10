/**
 * 日期时间格式化工具
 */

/**
 * 格式化日期时间
 * @param date 日期字符串或Date对象
 * @param format 格式类型: 'datetime' | 'date' | 'time'
 * @returns 格式化后的字符串
 */
export function formatDateTime(date: string | Date | null | undefined, format: 'datetime' | 'date' | 'time' = 'datetime'): string {
  if (!date) return '-';
  
  try {
    const d = typeof date === 'string' ? new Date(date) : date;
    
    if (isNaN(d.getTime())) return '-';
    
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const seconds = String(d.getSeconds()).padStart(2, '0');
    
    switch (format) {
      case 'date':
        return `${year}-${month}-${day}`;
      case 'time':
        return `${hours}:${minutes}:${seconds}`;
      case 'datetime':
      default:
        return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    }
  } catch (error) {
    console.error('日期格式化失败:', error);
    return '-';
  }
}

/**
 * 格式化日期（仅日期部分）
 */
export function formatDate(date: string | Date | null | undefined): string {
  return formatDateTime(date, 'date');
}

/**
 * 格式化时间（仅时间部分）
 */
export function formatTime(date: string | Date | null | undefined): string {
  return formatDateTime(date, 'time');
}

