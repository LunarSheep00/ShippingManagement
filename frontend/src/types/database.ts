export interface Country {
  country_code: string;
  country_name: string;
  created_at?: string;
}

export interface Port {
  port_id: number;
  port_code?: string;
  country_code: string;
  port_name_en: string;
  port_name_cn: string;
  latitude?: string;
  longitude?: string;
  port_type?: number;
  province?: string;
  created_at?: string;
}

export interface SystemUser {
  user_id: number;
  username: string;
  password: string;
  email?: string;
  phone?: string;
  user_role: '系统管理员' | '观察员';
  created_at?: string;
}

export interface Ship {
  ship_id: number;
  ship_name: string;
  imo_number: string;
  ship_type: string;
  gross_tonnage?: number;
  ship_length?: number;
  ship_width?: number;
  draft_depth?: number;
  build_year?: number;
  flag_country?: string;
  ship_status: '在航' | '在港' | '维修';
  created_at?: string;
}

export interface ShipMaintenanceRecord {
  maintenance_id: number;
  ship_id: number;
  maintenance_date: string;
  maintenance_type: string;
  maintenance_description?: string;
  maintenance_cost?: number;
  created_at?: string;
}

export interface ShipCertificate {
  certificate_id: number;
  ship_id: number;
  certificate_type: string;
  issue_date: string;
  expiry_date: string;
  reminder_days?: number;
  created_at?: string;
}

export interface Cargo {
  cargo_id: number;
  cargo_name: string;
  cargo_type: string;
  cargo_weight?: number;
  cargo_volume?: number;
  created_at?: string;
}

export interface TransportOrder {
  order_id: number;
  ship_id: number;
  order_date: string;
  shipper: string;
  consignee: string;
  freight_amount?: number;
  transport_status: '待发运' | '运输中' | '已送达';
  tracking_info?: string;
  created_at?: string;
}

export interface OrderCargoRelation {
  relation_id: number;
  order_id: number;
  cargo_id: number;
  created_at?: string;
}

export interface Crew {
  crew_id: number;
  crew_name: string;
  crew_position: string;
  certificate_info?: string;
  certificate_expiry?: string;
  created_at?: string;
}

export interface CrewSchedule {
  schedule_id: number;
  ship_id: number;
  crew_id: number;
  schedule_date: string;
  shift_type: '白班' | '夜班' | '全天';
  created_at?: string;
}

export interface CrewAttendance {
  attendance_id: number;
  crew_id: number;
  attendance_date: string;
  attendance_status: '出勤' | '缺勤' | '迟到' | '早退';
  created_at?: string;
}

export interface Route {
  route_id: number;
  start_port_id: number;
  end_port_id: number;
  route_description: string;
  created_at?: string;
}

export interface VoyagePlan {
  voyage_plan_id: number;
  ship_id: number;
  route_id: number;
  planned_departure: string;
  planned_arrival: string;
  actual_arrival?: string;
  created_at?: string;
}

export interface DispatchOrder {
  dispatch_id: number;
  ship_id: number;
  dispatch_time: string;
  dispatch_description?: string;
  created_at?: string;
}

export interface BusinessReport {
  report_id: number;
  report_type: string;
  generation_date: string;
  created_at?: string;
}

export interface OperationStatistic {
  statistic_id: number;
  report_id: number;
  statistic_type: string;
  statistic_date: string;
  statistic_value: number;
  created_at?: string;
}
