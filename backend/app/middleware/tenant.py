from __future__ import annotations
"""Tenant Middleware — multi-tenant isolation and context propagation."""

from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
import contextvars

tenant_id_var = contextvars.ContextVar("tenant_id", default=1)
tenant_slug_var = contextvars.ContextVar("tenant_slug", default="default")


def get_current_tenant_id() -> int:
    """Helper function to fetch the current async request's tenant organization ID."""
    return tenant_id_var.get()


def resolve_authorized_tenant_id(user_org_id: int | None, requested_org_id: int | None, role: str) -> int:
    """
    Enforce tenant isolation when a route resolves a verified user:
    - Regular users (employee/manager/admin) are always scoped to their own organization.
    - Only super_admin may explicitly switch tenant context.
    """
    if role == "super_admin" and requested_org_id and requested_org_id > 0:
        return requested_org_id
    return user_org_id or 1


class TenantMiddleware(BaseHTTPMiddleware):
    """
    Propagates organization tenant context via contextvars.
    Security: Never blindly trust an unauthenticated X-Organization-Id header for
    tenant switching; store it only as a hint (request.state.requested_organization_id)
    and default active tenant_id to organization #1 until route-level auth validates
    the user's membership via resolve_authorized_tenant_id().
    """
    async def dispatch(self, request: Request, call_next):
        # 1. Capture X-Organization-Id only as an unverified hint
        requested_org_id: int | None = None
        org_id_header = request.headers.get("x-organization-id")
        if org_id_header:
            try:
                parsed = int(org_id_header)
                if parsed > 0:
                    requested_org_id = parsed
            except ValueError:
                requested_org_id = None

        org_id = 1

        # 2. Check X-Tenant-Slug or host subdomain (informational slug)
        slug = request.headers.get("x-tenant-slug", "default")
        host = request.headers.get("host", "")
        if "." in host and not host.startswith("localhost") and not host.startswith("127.0.0.1"):
            subdomain = host.split(".")[0]
            if subdomain and subdomain not in ("www", "api", "app"):
                slug = subdomain

        # Store in request.state
        request.state.organization_id = org_id
        request.state.requested_organization_id = requested_org_id
        request.state.tenant_slug = slug

        token_id = tenant_id_var.set(org_id)
        token_slug = tenant_slug_var.set(slug)

        try:
            response = await call_next(request)
            response.headers["X-Organization-Id"] = str(org_id)
            return response
        finally:
            tenant_id_var.reset(token_id)
            tenant_slug_var.reset(token_slug)
