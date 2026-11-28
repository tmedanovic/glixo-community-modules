wit_bindgen::generate!({ path: "wit", world: "contribution", generate_all });

use exports::glixo::contribution::guest::Guest;
use glixo_extension_sdk::http::{Broker, Header, Request};

pub(crate) struct HostBroker;

impl Broker for HostBroker {
    fn start(&mut self, request: Request) -> Result<u32, String> {
        let wit_request = glixo::http::types::HttpRequest {
            url: request.url, method: request.method,
            headers: request.headers.into_iter().map(|h| glixo::http::types::Header { name: h.name, value: h.value }).collect(),
            body: request.body.map(|bytes| bytes.into_iter().map(|byte| byte as u8).collect()),
            content_type: request.content_type, timeout_ms: request.timeout_ms,
            max_response_bytes: request.max_response_bytes, accepted_status_min: request.accepted_status_min,
            accepted_status_max: request.accepted_status_max, endpoint_handle: request.endpoint_handle,
            secret_handle: request.secret_handle, auth_header: request.auth_header, auth_scheme: request.auth_scheme,
        };
        glixo::host::glixo::http_start(&wit_request)
    }
    fn status(&mut self, handle: u32) -> Result<u16, String> { glixo::host::glixo::http_status(handle) }
    fn response_headers(&mut self, handle: u32) -> Result<Vec<Header>, String> {
        glixo::host::glixo::http_response_headers(handle).map(|headers| headers.into_iter()
            .map(|h| Header { name: h.name, value: h.value }).collect())
    }
    fn read(&mut self, handle: u32, max_bytes: u32) -> Result<Option<Vec<u8>>, String> {
        glixo::host::glixo::http_read(handle, max_bytes)
            .map(|chunk| chunk.map(|bytes| bytes.into_iter().map(|byte| byte as u8).collect()))
    }
    fn cancel(&mut self, handle: u32) { glixo::host::glixo::http_cancel(handle); }
    fn drop_response(&mut self, handle: u32) { glixo::host::glixo::http_drop(handle); }
}

struct Component;
export!(Component);

impl Guest for Component {
    fn invoke(request_json: String) -> Result<String, String> { crate::invoke(&request_json) }
}
