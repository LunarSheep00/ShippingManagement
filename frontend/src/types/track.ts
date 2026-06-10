export interface TrackPort {
  port_id: number;
  port_name_cn: string;
  port_code?: string;
  latitude: number;
  longitude: number;
  port_type?: number;
}

export interface TrackVoyage {
  voyage_plan_id: number;
  ship_id: number;
  ship_name: string;
  ship_status: '在航' | '在港' | '维修';
  imo_number: string;
  route_id: number;
  start_port: TrackPort;
  end_port: TrackPort;
  planned_departure: string;
  planned_arrival: string;
  actual_arrival?: string;
  track_coords?: [number, number][] | null;
}

export interface ShipDetail {
  ship: {
    ship_id: number;
    ship_name: string;
    imo_number: string;
    ship_type: string;
    gross_tonnage?: number;
    ship_length?: number;
    ship_width?: number;
    build_year?: number;
    flag_country?: string;
    ship_status: string;
  };
  voyage: TrackVoyage;
  orders: Array<{
    order_id: number;
    shipper: string;
    consignee: string;
    freight_amount?: number;
    transport_status: string;
    cargos: Array<{
      cargo_id: number;
      cargo_name: string;
      cargo_type: string;
      cargo_weight?: number;
      cargo_volume?: number;
    }>;
  }>;
  crew_on_duty: Array<{
    schedule_id: number;
    crew_name: string;
    crew_position: string;
    shift_type: string;
  }>;
}

export interface TrackFilterParams {
  ship_name?: string;
  ship_status?: string;
  start_port_id?: number;
  end_port_id?: number;
  time_from?: string;
  time_to?: string;
}

export interface TrackOverviewResponse {
  ports: TrackPort[];
  voyages: TrackVoyage[];
}

export interface ShipPosition {
  voyage_plan_id: number;
  lng: number;
  lat: number;
}
