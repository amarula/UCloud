package ucx

import "testing"

func TestInputIpBuilders(t *testing.T) {
	node := InputIp("ip", "IP address", "192.168.1.1", "serverIp")
	if node.Component != "input_ip" {
		t.Fatalf("expected input_ip, got %q", node.Component)
	}
	if node.BindPath != "serverIp" {
		t.Fatalf("expected bind path serverIp, got %q", node.BindPath)
	}
	if !node.Optimistic {
		t.Fatal("expected optimistic input")
	}
	if got := ValueAsString(node.Props["label"]); got != "IP address" {
		t.Fatalf("unexpected label %q", got)
	}
	if got := ValueAsString(node.Props["placeholder"]); got != "192.168.1.1" {
		t.Fatalf("unexpected placeholder %q", got)
	}
	if got := ValueAsString(node.Props["family"]); got != "ipv4" {
		t.Fatalf("expected ipv4 family, got %q", got)
	}

	ipv6 := InputIpEx("ip6", "IPv6 address", "", "serverIp6", "ipv6")
	if got := ValueAsString(ipv6.Props["family"]); got != "ipv6" {
		t.Fatalf("expected ipv6 family, got %q", got)
	}

	fallback := InputIpEx("ipx", "IP address", "", "serverIpx", "unknown")
	if got := ValueAsString(fallback.Props["family"]); got != "ipv4" {
		t.Fatalf("expected ipv4 fallback, got %q", got)
	}
}

func TestInputPortBuilder(t *testing.T) {
	node := InputPort("port", "Port", "serverPort", 1, 65535)
	if node.Component != "input_port" {
		t.Fatalf("expected input_port, got %q", node.Component)
	}
	if node.BindPath != "serverPort" {
		t.Fatalf("expected bind path serverPort, got %q", node.BindPath)
	}
	if !node.Optimistic {
		t.Fatal("expected optimistic input")
	}
	if got := ValueAsString(node.Props["label"]); got != "Port" {
		t.Fatalf("unexpected label %q", got)
	}
	if got := ValueAsS64(node.Props["min"]); got != 1 {
		t.Fatalf("unexpected min %d", got)
	}
	if got := ValueAsS64(node.Props["max"]); got != 65535 {
		t.Fatalf("unexpected max %d", got)
	}
}

func TestAddressInputsRequireExplicitId(t *testing.T) {
	for _, component := range []string{"input_ip", "input_port"} {
		t.Run(component, func(t *testing.T) {
			defer func() {
				if recover() == nil {
					t.Fatal("expected panic for interactive component without explicit id")
				}
			}()
			_ = NormalizeUiTree(Box().Children(UiNode{Component: component}))
		})
	}
}

func TestCollectInputBindPathsIncludesAddressInputs(t *testing.T) {
	root := Box().Children(
		InputIp("ip", "IP address", "", "serverIp"),
		InputPort("port", "Port", "serverPort", 1, 65535),
		InputIpEx("ip6", "IPv6 address", "", "serverIp6", "ipv6"),
	)

	paths := collectInputBindPaths(root)
	for _, expected := range []string{"serverIp", "serverPort", "serverIp6"} {
		found := false
		for _, path := range paths {
			if path == expected {
				found = true
				break
			}
		}
		if !found {
			t.Fatalf("expected rehydration path %q in %v", expected, paths)
		}
	}
}
