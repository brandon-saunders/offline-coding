# The application supplies the imports, inputs and callable definitions above.
def _convert(value, shape):
    if value is None:
        return None
    if shape.startswith("list[") and shape.endswith("]"):
        return [_convert(item, shape[5:-1]) for item in value]
    for cls, builder in NODE_TYPES.items():
        if shape.startswith(cls.__name__):
            return builder(cls, value)
    return value


def _arguments(values):
    return [_convert(value, shape) for value, shape in zip(deepcopy(values), TYPES, strict=True)]


def _execute(cls, args):
    actual = _arguments(args)
    result = getattr(cls(), METHOD)(*actual)
    if DUAL_OUTPUT:
        return {"returned": to_plain(result), "mutated": to_plain(actual[MUTATED])}
    return to_plain(actual[MUTATED] if MUTATED is not None else result)


def _oracle(args, ops):
    if not DESIGN:
        return _execute(Oracle, args)
    instance = Oracle(*deepcopy(args[0]))
    return [None] + [getattr(instance, op)(*deepcopy(values))
                     for op, values in zip(ops[1:], args[1:], strict=True)]


def _matches(args, expected, output):
    if DUAL_OUTPUT:
        if not all(isinstance(v, dict) and v.keys() == {"returned", "mutated"}
                   for v in (expected, output)):
            return False
        if COMPARISON == "exact":
            return all(same(output[name], expected[name]) for name in ("returned", "mutated"))
    if COMPARISON == "unordered":
        return isinstance(output, (list, tuple)) and sorted(output, key=repr) == sorted(expected, key=repr)
    if COMPARISON == "valid":
        return valid_answer(deepcopy(args), deepcopy(expected), deepcopy(output)) is True
    return same(output, expected)


def _validate(args, ops):
    if DESIGN:
        if (not ops or len(ops) != len(args) or ops[0] != LEARNER.__name__ or
                any(op not in ARITY or len(a) != ARITY[op] for op, a in zip(ops, args))):
            raise ValueError("Invalid operations")
    elif len(args) != len(PARAMS) or ops:
        raise ValueError("Invalid positional arguments")
    if in_bounds(deepcopy(args), deepcopy(ops)) is not True:
        raise ValueError("Case is outside the approved constraints")


def _exercise(args, ops, expected):
    if DESIGN:
        run_ops(LEARNER, list(ops), deepcopy(args), deepcopy(expected))
    else:
        check(lambda: _execute(LEARNER, args), expected, inputs=dict(zip(PARAMS, args)),
              valid=lambda out: _matches(args, expected, out), note=NOTE)


@pytest.mark.parametrize(("args", "ops", "expected"), LITERALS)
def test_cases(args, ops, expected):
    """Examples and edge cases from the agreed input and output contract."""
    _validate(args, ops)
    other = _oracle(args, ops)
    if not _matches(args, expected, other) or not _matches(args, expected, expected):
        raise ValueError("The independent oracle disagrees with a stated answer")
    _exercise(args, ops, expected)


def test_randomized():
    """Brute-force check against an independently implemented oracle on reproducible small inputs."""
    rng = random.Random(SEED)
    seen = set()
    for _ in range(40):
        case = small_case(rng)
        args, ops = case["args"], case.get("ops", [])
        _validate(args, ops)
        seen.add(repr((ops, args)))
        _exercise(args, ops, _oracle(args, ops))
    if len(seen) < 3:
        raise ValueError("Insufficient input diversity")


def _size(value):
    if isinstance(value, (str, list, tuple, dict)):
        return len(value)
    return abs(value) if isinstance(value, int) else 0


def test_performance():
    """Performance at the upper end of the input range with an independently known answer."""
    case = large_case()
    args, ops = case["args"], case.get("ops", [])
    _validate(args, ops)
    if max([len(ops)] + [_size(a) for a in args]) < LARGE_MIN:
        raise ValueError("The performance case is too small")
    _exercise(args, ops, case["expected"])
