declare module "@svg-maps/india" {
  export interface SvgMapLocation {
    id: string;
    name: string;
    path: string;
  }

  export interface SvgMapData {
    label: string;
    viewBox: string;
    locations: SvgMapLocation[];
  }

  const map: SvgMapData;
  export default map;
}
