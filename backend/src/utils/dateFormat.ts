/**
 * 日期格式化工具 - 后端使用
 * 将ISO日期字符串转换为MySQL DATETIME格式
 */

/**
 * 将ISO日期字符串或Date对象转换为MySQL DATETIME格式
 * @param date ISO日期字符串或Date对象
 * @returns MySQL DATETIME格式字符串 (YYYY-MM-DD HH:mm:ss)
 */
export function toMySQLDateTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');
  
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

/**
 * 将ISO日期字符串或Date对象转换为MySQL DATE格式
 * @param date ISO日期字符串或Date对象
 * @returns MySQL DATE格式字符串 (YYYY-MM-DD)
 */
export function toMySQLDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  
  return `${year}-${month}-${day}`;
}

