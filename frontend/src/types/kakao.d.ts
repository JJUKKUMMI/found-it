/**
 * 카카오맵 JS SDK 최소 타입 정의 (사용하는 부분만)
 * https://apis.map.kakao.com/web/documentation/
 */
export {}

declare global {
  namespace kakao.maps {
    function load(callback: () => void): void

    class LatLng {
      constructor(lat: number, lng: number)
      getLat(): number
      getLng(): number
    }

    class Map {
      constructor(container: HTMLElement, options: { center: LatLng; level?: number })
      setCenter(latlng: LatLng): void
      panTo(latlng: LatLng): void
      relayout(): void
    }

    class Marker {
      constructor(options: { position: LatLng; map?: Map })
      setPosition(latlng: LatLng): void
      setMap(map: Map | null): void
    }

    namespace event {
      interface MouseEvent {
        latLng: LatLng
      }
      function addListener(target: Map | Marker, type: 'click', handler: (e: MouseEvent) => void): void
    }

    namespace services {
      const Status: { readonly OK: string; readonly ZERO_RESULT: string; readonly ERROR: string }

      interface Coord2AddressResult {
        address: { address_name: string } | null
        road_address: { address_name: string; building_name: string } | null
      }

      class Geocoder {
        coord2Address(
          lng: number,
          lat: number,
          callback: (result: Coord2AddressResult[], status: string) => void,
        ): void
      }
    }
  }

  interface Window {
    kakao?: typeof kakao
  }
}
