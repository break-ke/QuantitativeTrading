import time
from threading import Lock

_cache: dict[str, tuple[float, any]] = {}
_lock = Lock()


def get_or_set(key: str, ttl: int, factory):
    """从缓存取值，过期则调用 factory 重新获取"""
    now = time.time()
    with _lock:
        if key in _cache:
            expires, value = _cache[key]
            if now < expires:
                return value
        value = factory()
        _cache[key] = (now + ttl, value)
        return value


def invalidate(key: str = None):
    """清除缓存"""
    with _lock:
        if key:
            _cache.pop(key, None)
        else:
            _cache.clear()
